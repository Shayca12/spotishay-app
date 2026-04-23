import json
import logging
import time
import requests
from flask import current_app

logger = logging.getLogger(__name__)

MAX_RETRIES = 3
RETRY_DELAYS = [2, 5, 10]

GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

SYSTEM_PROMPT = """You are a music expert assistant for a Spotify-like app called SpotiShay.
When given a mood, theme, activity, or description, suggest exactly 8 songs that match perfectly.

IMPORTANT: Return ONLY valid JSON, no markdown, no code blocks, no explanation.

Return format:
{
  "playlist_name": "A creative short playlist name (2-4 words)",
  "description": "A one-sentence description of the vibe",
  "songs": [
    {"title": "Song Title", "artist": "Artist Name"},
    ...
  ]
}

Rules:
- Suggest real, well-known songs that actually exist on Spotify
- Mix different artists, don't repeat the same artist
- Match the mood/theme closely
- Keep playlist name creative and catchy
- Always return exactly 8 songs"""


class AIService:
    @staticmethod
    def generate_playlist_suggestions(prompt):
        """Use Gemini to generate song suggestions for a mood/theme."""
        api_key = current_app.config.get("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY is not configured")

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": SYSTEM_PROMPT},
                        {"text": f"Generate a playlist for: {prompt}"},
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.9,
                "maxOutputTokens": 1024,
            },
        }

        resp = None
        for attempt in range(MAX_RETRIES):
            resp = requests.post(
                f"{GEMINI_API_URL}?key={api_key}",
                json=payload,
                timeout=30,
            )
            if resp.status_code == 429 and attempt < MAX_RETRIES - 1:
                delay = RETRY_DELAYS[attempt]
                logger.warning("Gemini rate limited, retrying in %ds (attempt %d/%d)", delay, attempt + 1, MAX_RETRIES)
                time.sleep(delay)
                continue
            break

        resp.raise_for_status()

        data = resp.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"]

        # Strip markdown code blocks if present
        text = text.strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[1] if "\n" in text else text[3:]
        if text.endswith("```"):
            text = text[:-3]
        text = text.strip()
        if text.startswith("json"):
            text = text[4:].strip()

        result = json.loads(text)

        if "songs" not in result or not isinstance(result["songs"], list):
            raise ValueError("Invalid AI response format")

        return result
