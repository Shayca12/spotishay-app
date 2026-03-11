from flask import Blueprint, request, jsonify
from app.features.auth_service import AuthService
from app.routes import jwt_required
from app.utils.rate_limit import rate_limit

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
@rate_limit(max_attempts=5, window_seconds=900, key_prefix="register")
def register():
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body required"}), 400

    token, error, status = AuthService.register(
        email=data.get("email"),
        password=data.get("password"),
        display_name=data.get("display_name"),
    )

    if error:
        return jsonify(error), status

    return jsonify({"token": token}), 201


@auth_bp.route("/login", methods=["POST"])
@rate_limit(max_attempts=10, window_seconds=900, key_prefix="login")
def login():
    data = request.get_json()
    if not data or not data.get("email") or not data.get("password"):
        return jsonify({"error": "Email and password required"}), 400

    token = AuthService.login(data["email"], data["password"])
    if not token:
        return jsonify({"error": "Invalid credentials"}), 401

    return jsonify({"token": token})


@auth_bp.route("/me", methods=["GET"])
@jwt_required
def me():
    return jsonify(request.current_user)
