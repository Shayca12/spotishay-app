from bson import ObjectId
from app.db.connection import get_db


class SongRepo:
    @staticmethod
    def collection():
        return get_db()["songs"]

    @staticmethod
    def find_all():
        return list(SongRepo.collection().find())

    @staticmethod
    def find_by_id(song_id):
        return SongRepo.collection().find_one({"_id": ObjectId(song_id)})

    @staticmethod
    def find_by_filepath(filepath):
        return SongRepo.collection().find_one({"filepath": filepath})

    @staticmethod
    def insert(song):
        result = SongRepo.collection().insert_one(song)
        song["_id"] = result.inserted_id
        return song

    @staticmethod
    def search(query):
        regex = {"$regex": query, "$options": "i"}
        return list(SongRepo.collection().find({
            "$or": [
                {"title": regex},
                {"artist": regex},
                {"album": regex},
            ]
        }))

    @staticmethod
    def delete_by_id(song_id):
        return SongRepo.collection().delete_one({"_id": ObjectId(song_id)})

    @staticmethod
    def get_distinct_albums():
        songs = list(SongRepo.collection().find())
        albums = {}
        for song in songs:
            key = song.get("album", "Unknown Album")
            if key not in albums:
                albums[key] = {
                    "name": key,
                    "artist": song.get("artist", "Unknown Artist"),
                    "cover_art": song.get("cover_art"),
                    "songs": [],
                }
            albums[key]["songs"].append(song)
        return list(albums.values())

    @staticmethod
    def get_distinct_artists():
        songs = list(SongRepo.collection().find())
        artists = {}
        for song in songs:
            key = song.get("artist", "Unknown Artist")
            if key not in artists:
                artists[key] = {
                    "name": key,
                    "cover_art": song.get("cover_art"),
                    "songs": [],
                }
            artists[key]["songs"].append(song)
        return list(artists.values())

    @staticmethod
    def find_by_album(album_name):
        return list(SongRepo.collection().find({"album": album_name}))

    @staticmethod
    def find_by_artist(artist_name):
        return list(SongRepo.collection().find({"artist": artist_name}))
