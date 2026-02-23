import os
import base64
from mutagen.mp3 import MP3
from mutagen.id3 import ID3
from flask import current_app
from app.db.song_repo import SongRepo
from app.models import serialize_doc, serialize_docs


class SongService:
    @staticmethod
    def get_all_songs():
        return serialize_docs(SongRepo.find_all())

    @staticmethod
    def get_song(song_id):
        return serialize_doc(SongRepo.find_by_id(song_id))

    @staticmethod
    def search_songs(query):
        return serialize_docs(SongRepo.search(query))

    @staticmethod
    def scan_music_folder():
        music_folder = current_app.config["MUSIC_FOLDER"]
        if not os.path.exists(music_folder):
            return {"added": 0, "skipped": 0}

        added = 0
        skipped = 0

        for filename in os.listdir(music_folder):
            if not filename.lower().endswith(".mp3"):
                continue

            filepath = os.path.join(music_folder, filename)

            if SongRepo.find_by_filepath(filepath):
                skipped += 1
                continue

            metadata = SongService._extract_metadata(filepath, filename)
            SongRepo.insert(metadata)
            added += 1

        return {"added": added, "skipped": skipped}

    @staticmethod
    def _extract_metadata(filepath, filename):
        song = {
            "title": os.path.splitext(filename)[0],
            "artist": "Unknown Artist",
            "album": "Unknown Album",
            "duration": 0,
            "filepath": filepath,
            "filename": filename,
            "cover_art": None,
        }

        try:
            audio = MP3(filepath)
            song["duration"] = int(audio.info.length)
        except Exception:
            pass

        try:
            tags = ID3(filepath)

            if tags.get("TIT2"):
                song["title"] = str(tags["TIT2"])
            if tags.get("TPE1"):
                song["artist"] = str(tags["TPE1"])
            if tags.get("TALB"):
                song["album"] = str(tags["TALB"])

            for key in tags:
                if key.startswith("APIC"):
                    apic = tags[key]
                    b64 = base64.b64encode(apic.data).decode("utf-8")
                    mime = apic.mime or "image/jpeg"
                    song["cover_art"] = f"data:{mime};base64,{b64}"
                    break
        except Exception:
            pass

        return song
