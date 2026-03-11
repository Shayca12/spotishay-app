import os
from flask import Blueprint, request, jsonify, send_from_directory, current_app
from app.features.song_service import SongService
from app.db.liked_repo import LikedRepo
from app.db.song_repo import SongRepo
from app.models import serialize_doc, serialize_docs
from app.routes import jwt_required

songs_bp = Blueprint("songs", __name__, url_prefix="/api/songs")


@songs_bp.route("", methods=["GET"])
@jwt_required
def list_songs():
    return jsonify(SongService.get_all_songs())


@songs_bp.route("/search", methods=["GET"])
@jwt_required
def search_songs():
    query = request.args.get("q", "")
    if not query:
        return jsonify([])
    return jsonify(SongService.search_songs(query))


@songs_bp.route("/scan", methods=["POST"])
@jwt_required
def scan():
    result = SongService.scan_music_folder()
    return jsonify(result)


@songs_bp.route("/<song_id>/stream", methods=["GET"])
@jwt_required
def stream(song_id):
    song = SongService.get_song(song_id)
    if not song:
        return jsonify({"error": "Song not found"}), 404

    filepath = song["filepath"]
    if not os.path.isfile(filepath):
        return jsonify({"error": "Audio file not found"}), 404

    file_size = os.path.getsize(filepath)
    range_header = request.headers.get("Range")

    if range_header:
        # Parse Range: bytes=start-end
        byte_range = range_header.replace("bytes=", "").split("-")
        start = int(byte_range[0])
        end = int(byte_range[1]) if byte_range[1] else file_size - 1
        end = min(end, file_size - 1)
        length = end - start + 1

        with open(filepath, "rb") as f:
            f.seek(start)
            data = f.read(length)

        from flask import Response
        response = Response(
            data,
            status=206,
            mimetype="audio/mpeg",
            direct_passthrough=True,
        )
        response.headers["Content-Range"] = f"bytes {start}-{end}/{file_size}"
        response.headers["Accept-Ranges"] = "bytes"
        response.headers["Content-Length"] = length
        return response

    directory = os.path.dirname(filepath)
    filename = song["filename"]
    response = send_from_directory(directory, filename, mimetype="audio/mpeg")
    response.headers["Accept-Ranges"] = "bytes"
    response.headers["Content-Length"] = file_size
    return response


@songs_bp.route("/<song_id>/like", methods=["POST"])
@jwt_required
def like_song(song_id):
    LikedRepo.add(song_id)
    return jsonify({"liked": True})


@songs_bp.route("/<song_id>/like", methods=["DELETE"])
@jwt_required
def unlike_song(song_id):
    LikedRepo.remove(song_id)
    return jsonify({"liked": False})


@songs_bp.route("/liked", methods=["GET"])
@jwt_required
def liked_songs():
    liked_ids = LikedRepo.get_liked_ids()
    songs = []
    for sid in liked_ids:
        try:
            song = SongRepo.find_by_id(sid)
            if song:
                s = serialize_doc(song)
                s["liked_at"] = next(
                    (d["liked_at"] for d in LikedRepo.find_all() if d["song_id"] == sid),
                    None,
                )
                songs.append(s)
        except Exception:
            pass
    return jsonify(songs)


@songs_bp.route("/liked/ids", methods=["GET"])
@jwt_required
def liked_song_ids():
    return jsonify(LikedRepo.get_liked_ids())


@songs_bp.route("/albums", methods=["GET"])
@jwt_required
def list_albums():
    albums = SongRepo.get_distinct_albums()
    result = []
    for album in albums:
        result.append({
            "name": album["name"],
            "artist": album["artist"],
            "cover_art": album["cover_art"],
            "song_count": len(album["songs"]),
            "songs": serialize_docs(album["songs"]),
        })
    return jsonify(result)


@songs_bp.route("/albums/<path:album_name>", methods=["GET"])
@jwt_required
def get_album(album_name):
    songs = SongRepo.find_by_album(album_name)
    if not songs:
        return jsonify({"error": "Album not found"}), 404
    return jsonify({
        "name": album_name,
        "artist": songs[0].get("artist", "Unknown Artist"),
        "cover_art": songs[0].get("cover_art"),
        "songs": serialize_docs(songs),
    })


@songs_bp.route("/artists", methods=["GET"])
@jwt_required
def list_artists():
    artists = SongRepo.get_distinct_artists()
    result = []
    for artist in artists:
        result.append({
            "name": artist["name"],
            "cover_art": artist["cover_art"],
            "song_count": len(artist["songs"]),
        })
    return jsonify(result)


@songs_bp.route("/artists/<path:artist_name>", methods=["GET"])
@jwt_required
def get_artist(artist_name):
    songs = SongRepo.find_by_artist(artist_name)
    if not songs:
        return jsonify({"error": "Artist not found"}), 404
    albums = {}
    for s in songs:
        a = s.get("album", "Unknown Album")
        if a not in albums:
            albums[a] = {"name": a, "cover_art": s.get("cover_art"), "songs": []}
        albums[a]["songs"].append(serialize_doc(s))
    return jsonify({
        "name": artist_name,
        "cover_art": songs[0].get("cover_art"),
        "songs": serialize_docs(songs),
        "albums": list(albums.values()),
    })
