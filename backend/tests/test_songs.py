import os
from unittest.mock import patch, MagicMock


def test_list_songs_empty(client, auth_headers):
    response = client.get("/api/songs", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_list_songs_unauthorized(client):
    response = client.get("/api/songs")
    assert response.status_code == 401


def test_scan_music_folder(client, auth_headers, app):
    mock_mp3 = MagicMock()
    mock_mp3.info.length = 180

    mock_tags = MagicMock()
    mock_tags.get.return_value = None
    mock_tags.__iter__ = MagicMock(return_value=iter([]))

    with app.app_context():
        music_folder = app.config["MUSIC_FOLDER"]
        os.makedirs(music_folder, exist_ok=True)

        test_file = os.path.join(music_folder, "test_song.mp3")
        with open(test_file, "w") as f:
            f.write("fake mp3")

        with patch("app.features.song_service.MP3", return_value=mock_mp3), \
             patch("app.features.song_service.ID3", return_value=mock_tags):
            response = client.post("/api/songs/scan", headers=auth_headers)
            assert response.status_code == 200
            data = response.get_json()
            assert data["added"] == 1
            assert data["skipped"] == 0

            response = client.post("/api/songs/scan", headers=auth_headers)
            data = response.get_json()
            assert data["added"] == 0
            assert data["skipped"] == 1

        os.remove(test_file)


def test_list_songs_after_scan(client, auth_headers, app):
    mock_mp3 = MagicMock()
    mock_mp3.info.length = 200

    mock_tags = MagicMock()
    mock_tags.get.side_effect = lambda k: MagicMock(__str__=lambda s: "Test Title") if k == "TIT2" else None
    mock_tags.__iter__ = MagicMock(return_value=iter([]))

    with app.app_context():
        music_folder = app.config["MUSIC_FOLDER"]
        os.makedirs(music_folder, exist_ok=True)

        test_file = os.path.join(music_folder, "another.mp3")
        with open(test_file, "w") as f:
            f.write("fake mp3")

        with patch("app.features.song_service.MP3", return_value=mock_mp3), \
             patch("app.features.song_service.ID3", return_value=mock_tags):
            client.post("/api/songs/scan", headers=auth_headers)

        response = client.get("/api/songs", headers=auth_headers)
        assert response.status_code == 200
        songs = response.get_json()
        assert len(songs) >= 1

        os.remove(test_file)


def test_search_songs(client, auth_headers, app):
    mock_mp3 = MagicMock()
    mock_mp3.info.length = 120

    mock_tags = MagicMock()
    mock_tags.get.side_effect = lambda k: MagicMock(__str__=lambda s: "Searchable Song") if k == "TIT2" else None
    mock_tags.__iter__ = MagicMock(return_value=iter([]))

    with app.app_context():
        music_folder = app.config["MUSIC_FOLDER"]
        os.makedirs(music_folder, exist_ok=True)

        test_file = os.path.join(music_folder, "searchable.mp3")
        with open(test_file, "w") as f:
            f.write("fake mp3")

        with patch("app.features.song_service.MP3", return_value=mock_mp3), \
             patch("app.features.song_service.ID3", return_value=mock_tags):
            client.post("/api/songs/scan", headers=auth_headers)

        response = client.get("/api/songs/search?q=searchable", headers=auth_headers)
        assert response.status_code == 200

        os.remove(test_file)


def test_search_empty_query(client, auth_headers):
    response = client.get("/api/songs/search?q=", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_token_as_query_param(client, auth_token):
    response = client.get(f"/api/songs?token={auth_token}")
    assert response.status_code == 200
