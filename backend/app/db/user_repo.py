import datetime
from bson import ObjectId
from werkzeug.security import generate_password_hash
from app.db.connection import get_db


class UserRepo:
    @staticmethod
    def collection():
        return get_db()["users"]

    @staticmethod
    def ensure_indexes():
        UserRepo.collection().create_index("email", unique=True)

    @staticmethod
    def find_by_email(email):
        return UserRepo.collection().find_one({"email": email.lower()})

    @staticmethod
    def find_by_id(user_id):
        return UserRepo.collection().find_one({"_id": ObjectId(user_id)})

    @staticmethod
    def create_user(email, password, display_name=None):
        email = email.lower().strip()
        if not display_name or not display_name.strip():
            display_name = email.split("@")[0]
        else:
            display_name = display_name.strip()

        user = {
            "email": email,
            "password": generate_password_hash(password, method="pbkdf2:sha256"),
            "display_name": display_name,
            "created_at": datetime.datetime.utcnow(),
        }
        result = UserRepo.collection().insert_one(user)
        user["_id"] = result.inserted_id
        return user

    @staticmethod
    def update_user(user_id, fields):
        """Update user fields. Returns updated user document."""
        UserRepo.collection().update_one(
            {"_id": ObjectId(user_id)},
            {"$set": fields}
        )
        return UserRepo.find_by_id(user_id)

    @staticmethod
    def set_avatar(user_id, avatar_id):
        """Set GridFS avatar file ID on user document."""
        UserRepo.collection().update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"avatar_id": avatar_id}}
        )
