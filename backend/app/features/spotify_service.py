import time
import logging
import requests
from flask import current_app

logger = logging.getLogger(__name__)


class SpotifyService:
    _token = None
    _token_expires = 0

    @classmethod
    def _get_token(cls):
        if cls._token and time.time() < cls._token_expires:
            return cls._token

        client_id = current_app.config.get("SPOTIFY_CLIENT_ID")
        client_secret = current_app.config.get("SPOTIFY_CLIENT_SECRET")

        if not client_id or not client_secret:
            raise ValueError("SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET must be set")

        resp = requests.post(
            "https://accounts.spotify.com/api/token",
            data={"grant_type": "client_credentials"},
            auth=(client_id, client_secret),
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        cls._token = data["access_token"]
        cls._token_expires = time.time() + data["expires_in"] - 60
        return cls._token

    @classmethod
    def _headers(cls):
        return {"Authorization": f"Bearer {cls._get_token()}"}

    @classmethod
    def _api_get(cls, path, params=None):
        resp = requests.get(
            f"https://api.spotify.com/v1{path}",
            headers=cls._headers(),
            params=params,
            timeout=10,
        )
        resp.raise_for_status()
        return resp.json()

    @staticmethod
    def _normalize_track(track):
        if not track:
            return None
        artists = track.get("artists", [])
        album = track.get("album", {})
        images = album.get("images", [])
        return {
            "id": track["id"],
            "title": track.get("name", "Unknown"),
            "artist": artists[0]["name"] if artists else "Unknown Artist",
            "artist_id": artists[0]["id"] if artists else None,
            "album": album.get("name", "Unknown Album"),
            "album_id": album.get("id"),
            "cover_art": images[0]["url"] if images else None,
            "preview_url": track.get("preview_url"),
            "duration": (track.get("duration_ms") or 0) // 1000,
        }

    @classmethod
    def search(cls, query, search_type="track", limit=20):
        data = cls._api_get("/search", {
            "q": query,
            "type": search_type,
            "limit": limit,
            "market": "US",
        })
        result = {}
        if "tracks" in data:
            result["tracks"] = [
                cls._normalize_track(t) for t in data["tracks"]["items"]
                if t.get("preview_url")
            ]
        if "artists" in data:
            result["artists"] = [
                {
                    "id": a["id"],
                    "name": a["name"],
                    "image": a["images"][0]["url"] if a.get("images") else None,
                    "genres": a.get("genres", []),
                }
                for a in data["artists"]["items"]
            ]
        if "albums" in data:
            result["albums"] = [
                {
                    "id": a["id"],
                    "name": a["name"],
                    "artist": a["artists"][0]["name"] if a.get("artists") else "Unknown",
                    "artist_id": a["artists"][0]["id"] if a.get("artists") else None,
                    "cover_art": a["images"][0]["url"] if a.get("images") else None,
                    "release_date": a.get("release_date"),
                    "total_tracks": a.get("total_tracks", 0),
                }
                for a in data["albums"]["items"]
            ]
        return result

    @classmethod
    def get_featured_playlists(cls, limit=12):
        data = cls._api_get("/browse/featured-playlists", {"limit": limit})
        playlists = data.get("playlists", {}).get("items", [])
        return [
            {
                "id": p["id"],
                "name": p["name"],
                "description": p.get("description", ""),
                "image": p["images"][0]["url"] if p.get("images") else None,
                "track_count": p.get("tracks", {}).get("total", 0),
            }
            for p in playlists
        ]

    @classmethod
    def get_new_releases(cls, limit=12):
        data = cls._api_get("/browse/new-releases", {"limit": limit})
        albums = data.get("albums", {}).get("items", [])
        return [
            {
                "id": a["id"],
                "name": a["name"],
                "artist": a["artists"][0]["name"] if a.get("artists") else "Unknown",
                "artist_id": a["artists"][0]["id"] if a.get("artists") else None,
                "cover_art": a["images"][0]["url"] if a.get("images") else None,
                "release_date": a.get("release_date"),
            }
            for a in albums
        ]

    @classmethod
    def get_playlist_tracks(cls, playlist_id, limit=50):
        data = cls._api_get(f"/playlists/{playlist_id}", {
            "fields": "id,name,description,images,tracks.items(track(id,name,artists,album,duration_ms,preview_url))",
            "market": "US",
        })
        tracks = [
            cls._normalize_track(item["track"])
            for item in data.get("tracks", {}).get("items", [])
            if item.get("track") and item["track"].get("preview_url")
        ]
        return {
            "id": data["id"],
            "name": data.get("name", ""),
            "description": data.get("description", ""),
            "image": data["images"][0]["url"] if data.get("images") else None,
            "tracks": tracks[:limit],
        }

    @classmethod
    def get_album(cls, album_id):
        data = cls._api_get(f"/albums/{album_id}", {"market": "US"})
        tracks = [
            cls._normalize_track({**t, "album": data})
            for t in data.get("tracks", {}).get("items", [])
            if t.get("preview_url")
        ]
        return {
            "id": data["id"],
            "name": data.get("name", ""),
            "artist": data["artists"][0]["name"] if data.get("artists") else "Unknown",
            "artist_id": data["artists"][0]["id"] if data.get("artists") else None,
            "cover_art": data["images"][0]["url"] if data.get("images") else None,
            "release_date": data.get("release_date"),
            "songs": tracks,
        }

    @classmethod
    def get_artist(cls, artist_id):
        artist = cls._api_get(f"/artists/{artist_id}")
        top_tracks = cls._api_get(f"/artists/{artist_id}/top-tracks", {"market": "US"})
        albums_data = cls._api_get(f"/artists/{artist_id}/albums", {
            "include_groups": "album,single",
            "limit": 20,
            "market": "US",
        })

        songs = [
            cls._normalize_track(t)
            for t in top_tracks.get("tracks", [])
            if t.get("preview_url")
        ]

        albums = [
            {
                "id": a["id"],
                "name": a["name"],
                "cover_art": a["images"][0]["url"] if a.get("images") else None,
                "release_date": a.get("release_date"),
                "total_tracks": a.get("total_tracks", 0),
            }
            for a in albums_data.get("items", [])
        ]

        return {
            "id": artist["id"],
            "name": artist.get("name", "Unknown"),
            "image": artist["images"][0]["url"] if artist.get("images") else None,
            "genres": artist.get("genres", []),
            "songs": songs,
            "albums": albums,
        }
