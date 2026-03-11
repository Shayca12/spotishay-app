from unittest.mock import patch

AI_RESPONSE = {
    "playlist_name": "Chill Vibes",
    "description": "Relaxing tunes for studying",
    "songs": [
        {"title": "Weightless", "artist": "Marconi Union"},
        {"title": "Clair de Lune", "artist": "Debussy"},
    ],
}

SPOTIFY_TRACK = {
    "id": "track123",
    "title": "Weightless",
    "artist": "Marconi Union",
    "artist_id": "art1",
    "album": "Weightless",
    "album_id": "alb1",
    "cover_art": "https://img.example.com/cover.jpg",
    "preview_url": None,
    "duration": 480,
}


def test_generate_playlist_no_prompt(client, auth_headers):
    resp = client.post("/api/ai/generate-playlist", json={}, headers=auth_headers)
    assert resp.status_code == 400
    assert "prompt" in resp.get_json()["error"]


def test_generate_playlist_unauthorized(client):
    resp = client.post("/api/ai/generate-playlist", json={"prompt": "chill"})
    assert resp.status_code == 401


@patch("app.routes.ai.SpotifyService.search")
@patch("app.routes.ai.AIService.generate_playlist_suggestions")
def test_generate_playlist_success(mock_ai, mock_spotify, client, auth_headers):
    mock_ai.return_value = AI_RESPONSE
    mock_spotify.return_value = {"tracks": [SPOTIFY_TRACK]}

    resp = client.post(
        "/api/ai/generate-playlist",
        json={"prompt": "chill study vibes"},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["matched"] > 0
    assert data["playlist"]["name"] == "Chill Vibes"
    mock_ai.assert_called_once_with("chill study vibes")


@patch("app.routes.ai.AIService.generate_playlist_suggestions")
def test_generate_playlist_ai_error(mock_ai, client, auth_headers):
    mock_ai.side_effect = ValueError("GEMINI_API_KEY is not configured")

    resp = client.post(
        "/api/ai/generate-playlist",
        json={"prompt": "chill"},
        headers=auth_headers,
    )
    assert resp.status_code == 400
