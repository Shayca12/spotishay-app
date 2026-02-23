import os


class Config:
    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    MONGO_DB = os.getenv("MONGO_DB", "spotishay")
    JWT_SECRET = os.getenv("JWT_SECRET", "super-secret-key-change-me")
    MUSIC_FOLDER = os.getenv("MUSIC_FOLDER", os.path.join(os.path.dirname(os.path.dirname(__file__)), "music"))


class TestConfig(Config):
    TESTING = True
    MONGO_URI = "mongodb://localhost:27017"
    MONGO_DB = "spotishay_test"
