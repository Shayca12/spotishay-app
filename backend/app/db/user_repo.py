from werkzeug.security import generate_password_hash
from app.db.connection import get_db


class UserRepo:
    @staticmethod
    def collection():
        return get_db()["users"]

    @staticmethod
    def find_by_username(username):
        return UserRepo.collection().find_one({"username": username})

    @staticmethod
    def create_user(username, password):
        user = {
            "username": username,
            "password": generate_password_hash(password, method="pbkdf2:sha256"),
        }
        result = UserRepo.collection().insert_one(user)
        user["_id"] = result.inserted_id
        return user

    @staticmethod
    def seed_default_user():
        if not UserRepo.find_by_username("admin"):
            UserRepo.create_user("admin", "admin")
