from unittest.mock import patch, MagicMock


MOCK_TRACK = {
    "id": "spotify123",
    "title": "Test Song",
    "artist": "Test Artist",
    "artist_id": "artist123",
    "album": "Test Album",
    "album_id": "album123",
    "cover_art": "https://example.com/cover.jpg",
    "preview_url": "https://p.scdn.co/mp3-preview/abc",
    "duration": 30,
}


def test_spotify_search_unauthorized(client):
    response = client.get("/api/songs/spotify/search?q=test")
    assert response.status_code == 401


def test_spotify_search_empty_query(client, auth_headers):
    response = client.get("/api/songs/spotify/search?q=", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["tracks"] == []


@patch("app.routes.songs.SpotifyService.search")
def test_spotify_search(mock_search, client, auth_headers):
    mock_search.return_value = {
        "tracks": [MOCK_TRACK],
        "artists": [],
        "albums": [],
    }
    response = client.get("/api/songs/spotify/search?q=test", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data["tracks"]) == 1
    assert data["tracks"][0]["title"] == "Test Song"


@patch("app.routes.songs.SpotifyService.get_featured_playlists")
def test_spotify_featured(mock_featured, client, auth_headers):
    mock_featured.return_value = [
        {"id": "pl1", "name": "Hot Hits", "image": None, "track_count": 50}
    ]
    response = client.get("/api/songs/spotify/featured", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 1
    assert data[0]["name"] == "Hot Hits"


@patch("app.routes.songs.SpotifyService.get_new_releases")
def test_spotify_new_releases(mock_releases, client, auth_headers):
    mock_releases.return_value = [
        {"id": "al1", "name": "New Album", "artist": "Artist", "cover_art": None}
    ]
    response = client.get("/api/songs/spotify/new-releases", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 1


@patch("app.routes.songs.SpotifyService.get_album")
def test_spotify_album(mock_album, client, auth_headers):
    mock_album.return_value = {
        "id": "album123",
        "name": "Test Album",
        "artist": "Test Artist",
        "songs": [MOCK_TRACK],
    }
    response = client.get("/api/songs/spotify/album/album123", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json()["name"] == "Test Album"


@patch("app.routes.songs.SpotifyService.get_artist")
def test_spotify_artist(mock_artist, client, auth_headers):
    mock_artist.return_value = {
        "id": "artist123",
        "name": "Test Artist",
        "songs": [MOCK_TRACK],
        "albums": [],
    }
    response = client.get("/api/songs/spotify/artist/artist123", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json()["name"] == "Test Artist"


def test_like_song(client, auth_headers):
    response = client.post(
        "/api/songs/spotify123/like",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.get_json()["liked"] is True


def test_unlike_song(client, auth_headers):
    client.post(
        "/api/songs/spotify123/like",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )
    response = client.delete("/api/songs/spotify123/like", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json()["liked"] is False


def test_liked_songs(client, auth_headers):
    client.post(
        "/api/songs/spotify123/like",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )
    response = client.get("/api/songs/liked", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 1
    assert data[0]["title"] == "Test Song"


def test_liked_ids(client, auth_headers):
    client.post(
        "/api/songs/spotify123/like",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )
    response = client.get("/api/songs/liked/ids", headers=auth_headers)
    assert response.status_code == 200
    assert "spotify123" in response.get_json()


def test_duplicate_like(client, auth_headers):
    client.post("/api/songs/spotify123/like", json={"track_data": MOCK_TRACK}, headers=auth_headers)
    client.post("/api/songs/spotify123/like", json={"track_data": MOCK_TRACK}, headers=auth_headers)
    response = client.get("/api/songs/liked/ids", headers=auth_headers)
    assert response.get_json().count("spotify123") == 1
