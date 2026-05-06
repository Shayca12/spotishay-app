import datetime
from app.db.connection import get_db


class LikedRepo:
    @staticmethod
    def collection():
        return get_db()["liked_songs"]

    @staticmethod
    def ensure_indexes():
        """Create compound unique index on (user_id, song_id)."""
        LikedRepo.collection().create_index(
            [("user_id", 1), ("song_id", 1)], unique=True
        )

    @staticmethod
    def find_all(user_id: str) -> list:
        return list(LikedRepo.collection().find({"user_id": user_id}).sort("liked_at", -1))

    @staticmethod
    def is_liked(user_id: str, song_id: str) -> bool:
        return LikedRepo.collection().find_one({"user_id": user_id, "song_id": song_id}) is not None

    @staticmethod
    def add(user_id: str, song_id: str, track_data=None):
        if not LikedRepo.is_liked(user_id, song_id):
            doc = {
                "user_id": user_id,
                "song_id": song_id,
                "liked_at": datetime.datetime.utcnow().isoformat(),
            }
            if track_data:
                doc["track_data"] = track_data
            LikedRepo.collection().insert_one(doc)

    @staticmethod
    def remove(user_id: str, song_id: str):
        LikedRepo.collection().delete_one({"user_id": user_id, "song_id": song_id})

    @staticmethod
    def get_liked_ids(user_id: str):
        return [doc["song_id"] for doc in LikedRepo.find_all(user_id)]

    @staticmethod
    def get_liked_songs(user_id: str):
        docs = LikedRepo.find_all(user_id)
        songs = []
        for doc in docs:
            track = doc.get("track_data")
            if track:
                track["liked_at"] = doc.get("liked_at")
                songs.append(track)
        return songs
