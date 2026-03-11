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


def test_create_playlist(client, auth_headers):
    response = client.post(
        "/api/playlists",
        json={"name": "My Playlist", "description": "A test playlist"},
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["name"] == "My Playlist"
    assert data["description"] == "A test playlist"
    assert "id" in data
    assert data["songs"] == []


def test_create_playlist_missing_name(client, auth_headers):
    response = client.post(
        "/api/playlists",
        json={"description": "No name"},
        headers=auth_headers,
    )
    assert response.status_code == 400


def test_list_playlists(client, auth_headers):
    client.post("/api/playlists", json={"name": "PL1"}, headers=auth_headers)
    client.post("/api/playlists", json={"name": "PL2"}, headers=auth_headers)

    response = client.get("/api/playlists", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 2


def test_get_playlist(client, auth_headers):
    create_resp = client.post(
        "/api/playlists",
        json={"name": "Get Test"},
        headers=auth_headers,
    )
    playlist_id = create_resp.get_json()["id"]

    response = client.get(f"/api/playlists/{playlist_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json()["name"] == "Get Test"


def test_get_playlist_not_found(client, auth_headers):
    response = client.get(
        "/api/playlists/000000000000000000000000",
        headers=auth_headers,
    )
    assert response.status_code == 404


def test_update_playlist(client, auth_headers):
    create_resp = client.post(
        "/api/playlists",
        json={"name": "Original"},
        headers=auth_headers,
    )
    playlist_id = create_resp.get_json()["id"]

    response = client.put(
        f"/api/playlists/{playlist_id}",
        json={"name": "Updated"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.get_json()["name"] == "Updated"


def test_delete_playlist(client, auth_headers):
    create_resp = client.post(
        "/api/playlists",
        json={"name": "To Delete"},
        headers=auth_headers,
    )
    playlist_id = create_resp.get_json()["id"]

    response = client.delete(
        f"/api/playlists/{playlist_id}",
        headers=auth_headers,
    )
    assert response.status_code == 200

    response = client.get(f"/api/playlists/{playlist_id}", headers=auth_headers)
    assert response.status_code == 404


def test_add_song_to_playlist(client, auth_headers):
    create_resp = client.post(
        "/api/playlists",
        json={"name": "With Songs"},
        headers=auth_headers,
    )
    playlist_id = create_resp.get_json()["id"]

    response = client.post(
        f"/api/playlists/{playlist_id}/songs",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )
    assert response.status_code == 200
    songs = response.get_json()["songs"]
    assert len(songs) == 1
    assert songs[0]["id"] == "spotify123"


def test_add_song_missing_data(client, auth_headers):
    create_resp = client.post(
        "/api/playlists",
        json={"name": "No Track Data"},
        headers=auth_headers,
    )
    playlist_id = create_resp.get_json()["id"]

    response = client.post(
        f"/api/playlists/{playlist_id}/songs",
        json={},
        headers=auth_headers,
    )
    assert response.status_code == 400


def test_remove_song_from_playlist(client, auth_headers):
    create_resp = client.post(
        "/api/playlists",
        json={"name": "Remove Songs"},
        headers=auth_headers,
    )
    playlist_id = create_resp.get_json()["id"]

    client.post(
        f"/api/playlists/{playlist_id}/songs",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )

    response = client.delete(
        f"/api/playlists/{playlist_id}/songs/spotify123",
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert len(response.get_json()["songs"]) == 0


def test_add_duplicate_song(client, auth_headers):
    create_resp = client.post(
        "/api/playlists",
        json={"name": "Dup Test"},
        headers=auth_headers,
    )
    playlist_id = create_resp.get_json()["id"]

    client.post(
        f"/api/playlists/{playlist_id}/songs",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )
    client.post(
        f"/api/playlists/{playlist_id}/songs",
        json={"track_data": MOCK_TRACK},
        headers=auth_headers,
    )

    response = client.get(f"/api/playlists/{playlist_id}", headers=auth_headers)
    songs = response.get_json()["songs"]
    assert len(songs) == 1
