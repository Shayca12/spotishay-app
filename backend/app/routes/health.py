from flask import Blueprint

health_bp = Blueprint("health", __name__)

@health_bp.get("/healthz")
def healthz():
    return "OK Ishai is the best", 200
