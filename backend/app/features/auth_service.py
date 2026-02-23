import jwt
import datetime
from werkzeug.security import check_password_hash
from flask import current_app
from app.db.user_repo import UserRepo
from app.models import serialize_doc


class AuthService:
    @staticmethod
    def seed_user():
        UserRepo.seed_default_user()

    @staticmethod
    def login(username, password):
        user = UserRepo.find_by_username(username)
        if not user or not check_password_hash(user["password"], password):
            return None
        token = jwt.encode(
            {
                "user_id": str(user["_id"]),
                "username": user["username"],
                "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7),
            },
            current_app.config["JWT_SECRET"],
            algorithm="HS256",
        )
        return token

    @staticmethod
    def decode_token(token):
        try:
            return jwt.decode(
                token,
                current_app.config["JWT_SECRET"],
                algorithms=["HS256"],
            )
        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
            return None

    @staticmethod
    def get_current_user(token):
        payload = AuthService.decode_token(token)
        if not payload:
            return None
        user = UserRepo.find_by_username(payload["username"])
        if not user:
            return None
        serialized = serialize_doc(user)
        serialized.pop("password", None)
        return serialized
