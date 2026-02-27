from flask import Flask
from flask_cors import CORS
from app.config import Config
from app.db.connection import init_db, close_db
from app.features.auth_service import AuthService

from app.metrics import setup_metrics  # ✅ NEW


def create_app(config=None):
    app = Flask(__name__)

    app.config.from_object(config or Config)
    app.config["JWT_SECRET"] = app.config.get("JWT_SECRET", Config.JWT_SECRET)
    app.config["MUSIC_FOLDER"] = app.config.get("MUSIC_FOLDER", Config.MUSIC_FOLDER)

    CORS(app)

    init_db(app.config["MONGO_URI"], app.config.get("MONGO_DB", "spotishay"))

    with app.app_context():
        AuthService.seed_user()

    from app.routes.auth import auth_bp
    from app.routes.songs import songs_bp
    from app.routes.playlists import playlists_bp
    from app.routes.health import health_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(songs_bp)
    app.register_blueprint(playlists_bp)
    app.register_blueprint(health_bp)

    # ✅ Prometheus metrics endpoint + instrumentation
    setup_metrics(app)

    @app.teardown_appcontext
    def shutdown(exception=None):
        pass

    return app
