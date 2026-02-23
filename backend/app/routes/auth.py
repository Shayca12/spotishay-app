from flask import Blueprint, request, jsonify
from app.features.auth_service import AuthService
from app.routes import jwt_required

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    if not data or not data.get("username") or not data.get("password"):
        return jsonify({"error": "Username and password required"}), 400

    token = AuthService.login(data["username"], data["password"])
    if not token:
        return jsonify({"error": "Invalid credentials"}), 401

    return jsonify({"token": token})


@auth_bp.route("/me", methods=["GET"])
@jwt_required
def me():
    return jsonify(request.current_user)
