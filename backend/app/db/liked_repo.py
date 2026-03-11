import datetime
from app.db.connection import get_db


class LikedRepo:
    @staticmethod
    def collection():
        return get_db()["liked_songs"]

    @staticmethod
    def find_all():
        return list(LikedRepo.collection().find().sort("liked_at", -1))

    @staticmethod
    def is_liked(song_id):
        return LikedRepo.collection().find_one({"song_id": song_id}) is not None

    @staticmethod
    def add(song_id, track_data=None):
        if not LikedRepo.is_liked(song_id):
            doc = {
                "song_id": song_id,
                "liked_at": datetime.datetime.utcnow().isoformat(),
            }
            if track_data:
                doc["track_data"] = track_data
            LikedRepo.collection().insert_one(doc)

    @staticmethod
    def remove(song_id):
        LikedRepo.collection().delete_one({"song_id": song_id})

    @staticmethod
    def get_liked_ids():
        return [doc["song_id"] for doc in LikedRepo.find_all()]

    @staticmethod
    def get_liked_songs():
        docs = LikedRepo.find_all()
        songs = []
        for doc in docs:
            track = doc.get("track_data")
            if track:
                track["liked_at"] = doc.get("liked_at")
                songs.append(track)
        return songs
