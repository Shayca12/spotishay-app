from flask import Blueprint, request, jsonify
from app.features.spotify_service import SpotifyService
from app.db.liked_repo import LikedRepo
from app.routes import jwt_required

songs_bp = Blueprint("songs", __name__, url_prefix="/api/songs")


@songs_bp.route("/spotify/search", methods=["GET"])
@jwt_required
def spotify_search():
    query = request.args.get("q", "")
    search_type = request.args.get("type", "track,artist,album")
    if not query:
        return jsonify({"tracks": [], "artists": [], "albums": []})
    try:
        return jsonify(SpotifyService.search(query, search_type))
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@songs_bp.route("/spotify/featured", methods=["GET"])
@jwt_required
def spotify_featured():
    try:
        return jsonify(SpotifyService.get_featured_playlists())
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@songs_bp.route("/spotify/new-releases", methods=["GET"])
@jwt_required
def spotify_new_releases():
    try:
        return jsonify(SpotifyService.get_new_releases())
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@songs_bp.route("/spotify/playlist/<playlist_id>", methods=["GET"])
@jwt_required
def spotify_playlist(playlist_id):
    try:
        return jsonify(SpotifyService.get_playlist_tracks(playlist_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@songs_bp.route("/spotify/album/<album_id>", methods=["GET"])
@jwt_required
def spotify_album(album_id):
    try:
        return jsonify(SpotifyService.get_album(album_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@songs_bp.route("/spotify/artist/<artist_id>", methods=["GET"])
@jwt_required
def spotify_artist(artist_id):
    try:
        return jsonify(SpotifyService.get_artist(artist_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 502


@songs_bp.route("/<song_id>/like", methods=["POST"])
@jwt_required
def like_song(song_id):
    data = request.get_json() or {}
    track_data = data.get("track_data")
    LikedRepo.add(song_id, track_data)
    return jsonify({"liked": True})


@songs_bp.route("/<song_id>/like", methods=["DELETE"])
@jwt_required
def unlike_song(song_id):
    LikedRepo.remove(song_id)
    return jsonify({"liked": False})


@songs_bp.route("/liked", methods=["GET"])
@jwt_required
def liked_songs():
    songs = LikedRepo.get_liked_songs()
    return jsonify(songs)


@songs_bp.route("/liked/ids", methods=["GET"])
@jwt_required
def liked_song_ids():
    return jsonify(LikedRepo.get_liked_ids())
