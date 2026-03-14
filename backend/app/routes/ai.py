import logging
import requests as http_requests
from flask import Blueprint, request, jsonify
from app.features.ai_service import AIService
from app.features.spotify_service import SpotifyService
from app.features.playlist_service import PlaylistService
from app.routes import jwt_required

logger = logging.getLogger(__name__)

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/generate-playlist", methods=["POST"])
@jwt_required
def generate_playlist():
    """Generate a playlist from a mood/theme using Gemini AI + Spotify."""
    data = request.get_json()
    prompt = data.get("prompt", "").strip() if data else ""
    if not prompt:
        return jsonify({"error": "prompt is required"}), 400

    try:
        # 1. Get AI suggestions
        suggestions = AIService.generate_playlist_suggestions(prompt)

        # 2. Search Spotify for each suggested song
        found_tracks = []
        for song in suggestions.get("songs", []):
            query = f"{song['title']} {song['artist']}"
            try:
                results = SpotifyService.search(query, "track", 1)
                tracks = results.get("tracks", [])
                if tracks:
                    found_tracks.append(tracks[0])
            except Exception as e:
                logger.warning("Spotify search failed for %s: %s", query, e)

        if not found_tracks:
            return jsonify({"error": "Could not find any songs on Spotify"}), 404

        # 3. Create playlist with AI-generated name
        playlist_name = suggestions.get("playlist_name", f"AI: {prompt[:30]}")
        description = suggestions.get("description", f"AI-generated playlist for: {prompt}")
        playlist = PlaylistService.create_playlist(playlist_name, description)

        # 4. Add found tracks to the playlist
        for track in found_tracks:
            PlaylistService.add_song(playlist["id"], track)

        # Re-fetch to get full playlist with songs
        playlist = PlaylistService.get_playlist(playlist["id"])

        return jsonify({
            "playlist": playlist,
            "matched": len(found_tracks),
            "total_suggested": len(suggestions.get("songs", [])),
        }), 201

    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except http_requests.exceptions.HTTPError as e:
        if e.response is not None and e.response.status_code == 429:
            logger.warning("Gemini rate limit exceeded after retries: %s", e)
            return jsonify({"error": "AI service is busy, please try again in a moment"}), 429
        logger.error("AI playlist generation failed: %s", e)
        return jsonify({"error": "Failed to generate playlist"}), 500
    except Exception as e:
        logger.error("AI playlist generation failed: %s", e)
        return jsonify({"error": "Failed to generate playlist"}), 500
