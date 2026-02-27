from flask import Blueprint

health_bp = Blueprint("health", __name__)

@health_bp.get("/healthz")
def healthz():
    return "ok Topzaz is a Beautiful boy, and everyone like", 200
