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


@auth_bp.route("/profile", methods=["PUT"])
@jwt_required
def update_profile():
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body required"}), 400

    user, error, status = AuthService.update_profile(
        user_id=request.current_user["id"],
        display_name=data.get("display_name"),
    )

    if error:
        return jsonify(error), status

    return jsonify(user)


@auth_bp.route("/avatar", methods=["POST"])
@jwt_required
def upload_avatar():
    if "avatar" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["avatar"]
    if not file.filename:
        return jsonify({"error": "No file selected"}), 400

    file_data = file.read()
    avatar_id, error, status = AuthService.save_avatar(
        user_id=request.current_user["id"],
        file_data=file_data,
        content_type=file.content_type,
    )

    if error:
        return jsonify(error), status

    return jsonify({"avatar_id": avatar_id}), 200


@auth_bp.route("/avatar/<user_id>", methods=["GET"])
def get_avatar(user_id):
    from flask import Response
    file_data, content_type = AuthService.get_avatar(user_id)
    if not file_data:
        return jsonify({"error": "Avatar not found"}), 404

    return Response(file_data, mimetype=content_type)
