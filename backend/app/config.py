import os
import secrets
import logging

logger = logging.getLogger(__name__)


def _get_jwt_secret():
    secret = os.getenv("JWT_SECRET")
    if not secret:
        secret = secrets.token_hex(32)
        logger.warning("JWT_SECRET not set — using random secret (tokens won't survive restart)")
    return secret


class Config:
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    MONGO_DB = os.getenv("MONGO_DB", "spotishay")
    JWT_SECRET = _get_jwt_secret()
    MUSIC_FOLDER = os.getenv("MUSIC_FOLDER", os.path.join(os.path.dirname(os.path.dirname(__file__)), "music"))


class TestConfig(Config):
    TESTING = True
    MONGO_URI = "mongodb://localhost:27017"
    MONGO_DB = "spotishay_test"
    JWT_SECRET = "test-secret"
