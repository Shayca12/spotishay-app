from bson import ObjectId
from app.db.connection import get_db


class PlaylistRepo:
    @staticmethod
    def collection():
        return get_db()["playlists"]

    @staticmethod
    def find_all():
        return list(PlaylistRepo.collection().find())

    @staticmethod
    def find_by_id(playlist_id):
        return PlaylistRepo.collection().find_one({"_id": ObjectId(playlist_id)})

    @staticmethod
    def create(name, description=""):
        playlist = {
            "name": name,
            "description": description,
            "songs": [],
        }
        result = PlaylistRepo.collection().insert_one(playlist)
        playlist["_id"] = result.inserted_id
        return playlist

    @staticmethod
    def update(playlist_id, data):
        PlaylistRepo.collection().update_one(
            {"_id": ObjectId(playlist_id)},
            {"$set": data},
        )
        return PlaylistRepo.find_by_id(playlist_id)

    @staticmethod
    def delete(playlist_id):
        return PlaylistRepo.collection().delete_one({"_id": ObjectId(playlist_id)})

    @staticmethod
    def add_song(playlist_id, track_data):
        """Add a track (full data object) to the playlist, avoiding duplicates by track id."""
        playlist = PlaylistRepo.find_by_id(playlist_id)
        if playlist:
            existing_ids = {s.get("id") for s in playlist.get("songs", []) if isinstance(s, dict)}
            if track_data.get("id") not in existing_ids:
                PlaylistRepo.collection().update_one(
                    {"_id": ObjectId(playlist_id)},
                    {"$push": {"songs": track_data}},
                )
        return PlaylistRepo.find_by_id(playlist_id)

    @staticmethod
    def remove_song(playlist_id, song_id):
        PlaylistRepo.collection().update_one(
            {"_id": ObjectId(playlist_id)},
            {"$pull": {"songs": {"id": song_id}}},
        )
        return PlaylistRepo.find_by_id(playlist_id)
