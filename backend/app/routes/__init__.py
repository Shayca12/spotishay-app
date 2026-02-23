from functools import wraps
from flask import request, jsonify
from app.features.auth_service import AuthService


def jwt_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None

        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]

        if not token:
            token = request.args.get("token")

        if not token:
            return jsonify({"error": "Token required"}), 401

        user = AuthService.get_current_user(token)
        if not user:
            return jsonify({"error": "Invalid token"}), 401

        request.current_user = user
        return f(*args, **kwargs)

    return decorated
