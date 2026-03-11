from app.db.playlist_repo import PlaylistRepo
from app.models import serialize_doc, serialize_docs


class PlaylistService:
    @staticmethod
    def get_all_playlists():
        playlists = serialize_docs(PlaylistRepo.find_all())
        # Add song_count for list view
        for p in playlists:
            p["song_count"] = len(p.get("songs", []))
        return playlists

    @staticmethod
    def get_playlist(playlist_id):
        return serialize_doc(PlaylistRepo.find_by_id(playlist_id))

    @staticmethod
    def create_playlist(name, description=""):
        playlist = PlaylistRepo.create(name, description)
        return serialize_doc(playlist)

    @staticmethod
    def update_playlist(playlist_id, data):
        allowed = {k: v for k, v in data.items() if k in ("name", "description")}
        playlist = PlaylistRepo.update(playlist_id, allowed)
        return serialize_doc(playlist)

    @staticmethod
    def delete_playlist(playlist_id):
        PlaylistRepo.delete(playlist_id)

    @staticmethod
    def add_song(playlist_id, track_data):
        playlist = PlaylistRepo.add_song(playlist_id, track_data)
        return serialize_doc(playlist)

    @staticmethod
    def remove_song(playlist_id, song_id):
        playlist = PlaylistRepo.remove_song(playlist_id, song_id)
        return serialize_doc(playlist)
