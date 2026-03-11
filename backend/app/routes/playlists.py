from flask import Blueprint, request, jsonify
from app.features.playlist_service import PlaylistService
from app.routes import jwt_required

playlists_bp = Blueprint("playlists", __name__, url_prefix="/api/playlists")


@playlists_bp.route("", methods=["GET"])
@jwt_required
def list_playlists():
    return jsonify(PlaylistService.get_all_playlists())


@playlists_bp.route("", methods=["POST"])
@jwt_required
def create_playlist():
    data = request.get_json()
    if not data or not data.get("name"):
        return jsonify({"error": "Name is required"}), 400
    playlist = PlaylistService.create_playlist(
        data["name"], data.get("description", "")
    )
    return jsonify(playlist), 201


@playlists_bp.route("/<playlist_id>", methods=["GET"])
@jwt_required
def get_playlist(playlist_id):
    playlist = PlaylistService.get_playlist(playlist_id)
    if not playlist:
        return jsonify({"error": "Playlist not found"}), 404
    return jsonify(playlist)


@playlists_bp.route("/<playlist_id>", methods=["PUT"])
@jwt_required
def update_playlist(playlist_id):
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400
    playlist = PlaylistService.update_playlist(playlist_id, data)
    return jsonify(playlist)


@playlists_bp.route("/<playlist_id>", methods=["DELETE"])
@jwt_required
def delete_playlist(playlist_id):
    PlaylistService.delete_playlist(playlist_id)
    return jsonify({"message": "Playlist deleted"})


@playlists_bp.route("/<playlist_id>/songs", methods=["POST"])
@jwt_required
def add_song(playlist_id):
    data = request.get_json()
    if not data or not data.get("track_data"):
        return jsonify({"error": "track_data is required"}), 400
    playlist = PlaylistService.add_song(playlist_id, data["track_data"])
    return jsonify(playlist)


@playlists_bp.route("/<playlist_id>/songs/<song_id>", methods=["DELETE"])
@jwt_required
def remove_song(playlist_id, song_id):
    playlist = PlaylistService.remove_song(playlist_id, song_id)
    return jsonify(playlist)
