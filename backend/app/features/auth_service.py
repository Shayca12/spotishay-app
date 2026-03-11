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
                "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7),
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
        # Add avatar URL if avatar exists
        if serialized.get("avatar_id"):
            serialized["avatar_url"] = f"/api/auth/avatar/{serialized['id']}"
            serialized.pop("avatar_id", None)
        else:
            serialized["avatar_url"] = None
            serialized.pop("avatar_id", None)
        return serialized

    @staticmethod
    def update_profile(user_id, display_name):
        """Update user profile. Returns (user_dict, None, None) on success, (None, error_dict, status) on failure."""
        if display_name is not None:
            display_name = sanitize_string(display_name)
            err = validate_display_name(display_name)
            if err:
                return None, {"error": err}, 400
            if not display_name or not display_name.strip():
                return None, {"error": "Display name cannot be empty"}, 400
            display_name = display_name.strip()

        fields = {}
        if display_name:
            fields["display_name"] = display_name

        if not fields:
            return None, {"error": "No fields to update"}, 400

        user = UserRepo.update_user(user_id, fields)
        if not user:
            return None, {"error": "User not found"}, 404

        serialized = serialize_doc(user)
        serialized.pop("password", None)
        if serialized.get("avatar_id"):
            serialized["avatar_url"] = f"/api/auth/avatar/{serialized['id']}"
            serialized.pop("avatar_id", None)
        else:
            serialized["avatar_url"] = None
            serialized.pop("avatar_id", None)
        return serialized, None, None

    @staticmethod
    def save_avatar(user_id, file_data, content_type):
        """Save avatar to GridFS. Returns (avatar_id, None, None) on success, (None, error_dict, status) on failure."""
        import gridfs
        from app.db.connection import get_db

        allowed_types = {"image/jpeg", "image/png", "image/webp"}
        if content_type not in allowed_types:
            return None, {"error": "Only JPEG, PNG, and WebP images are allowed"}, 400

        # Max 2MB
        if len(file_data) > 2 * 1024 * 1024:
            return None, {"error": "Image must be 2MB or less"}, 400

        db = get_db()
        fs = gridfs.GridFS(db)

        # Delete old avatar if exists
        user = UserRepo.find_by_id(user_id)
        if user and user.get("avatar_id"):
            try:
                fs.delete(user["avatar_id"])
            except Exception:
                pass

        avatar_id = fs.put(file_data, content_type=content_type, filename=f"avatar_{user_id}")
        UserRepo.set_avatar(user_id, avatar_id)
        return str(avatar_id), None, None

    @staticmethod
    def get_avatar(user_id):
        """Get avatar file from GridFS. Returns (file_data, content_type) or (None, None)."""
        import gridfs
        from app.db.connection import get_db

        user = UserRepo.find_by_id(user_id)
        if not user or not user.get("avatar_id"):
            return None, None

        db = get_db()
        fs = gridfs.GridFS(db)
        try:
            grid_file = fs.get(user["avatar_id"])
            return grid_file.read(), grid_file.content_type
        except gridfs.NoFile:
            return None, None
