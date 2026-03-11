import jwt
import datetime
from werkzeug.security import check_password_hash
from flask import current_app
from app.db.user_repo import UserRepo
from app.models import serialize_doc
from app.utils.validation import validate_email, validate_password, validate_display_name, sanitize_string


class AuthService:
    @staticmethod
    def register(email, password, display_name=None):
        """Register a new user. Returns (token, None, None) on success, (None, error_dict, status) on failure."""
        email = sanitize_string(email) if email else email
        display_name = sanitize_string(display_name) if display_name else display_name

        err = validate_email(email)
        if err:
            return None, {"error": err}, 400

        err = validate_password(password)
        if err:
            return None, {"error": err}, 400

        err = validate_display_name(display_name)
        if err:
            return None, {"error": err}, 400

        if UserRepo.find_by_email(email):
            return None, {"error": "Email already registered"}, 409

        user = UserRepo.create_user(email, password, display_name)
        token = AuthService._generate_token(user)
        return token, None, None

    @staticmethod
    def login(email, password):
        """Authenticate user. Returns token or None."""
        if not email or not password:
            return None
        email = email.lower().strip()
        user = UserRepo.find_by_email(email)
        if not user or not check_password_hash(user["password"], password):
            return None
        return AuthService._generate_token(user)

    @staticmethod
    def _generate_token(user):
        return jwt.encode(
            {
                "user_id": str(user["_id"]),
                "email": user["email"],
                "display_name": user.get("display_name", ""),
                "exp": datetime.datetime.now(datetime.UTC) + datetime.timedelta(days=7),
            },
            current_app.config["JWT_SECRET"],
            algorithm="HS256",
        )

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
        user = UserRepo.find_by_id(payload["user_id"])
        if not user:
            return None
        serialized = serialize_doc(user)
        serialized.pop("password", None)
        return serialized
