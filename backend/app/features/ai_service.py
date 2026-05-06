import json
import logging
import re
import time
import requests
from flask import current_app

logger = logging.getLogger(__name__)

MAX_RETRIES = 3
RETRY_DELAYS = [2, 5, 10]

GEMINI_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash-lite",
]
GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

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


def _extract_text(data):
    """Extract the response text, skipping thinking parts (gemini-2.5 thinking models)."""
    parts = data["candidates"][0]["content"]["parts"]
    for part in parts:
        if not part.get("thought", False) and part.get("text"):
            return part["text"]
    return parts[0].get("text", "")


def _parse_json(text):
    """Extract and parse JSON from model response, handling markdown wrappers."""
    text = text.strip()
    # Strip ```json ... ``` or ``` ... ```
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    text = text.strip()
    # If there's still non-JSON prefix, find the first { ... }
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        text = match.group(0)
    return json.loads(text)


class AIService:
    @staticmethod
    def generate_playlist_suggestions(prompt):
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

        last_error = None
        for model in GEMINI_MODELS:
            url = GEMINI_BASE.format(model=model)
            resp = None
            for attempt in range(MAX_RETRIES):
                resp = requests.post(
                    f"{url}?key={api_key}",
                    json=payload,
                    timeout=30,
                )
                if resp.status_code in (429, 503) and attempt < MAX_RETRIES - 1:
                    delay = RETRY_DELAYS[attempt]
                    logger.warning(
                        "Gemini %s returned %d, retrying in %ds (attempt %d/%d)",
                        model, resp.status_code, delay, attempt + 1, MAX_RETRIES,
                    )
                    time.sleep(delay)
                    continue
                break

            if resp.status_code == 404:
                logger.warning("Gemini model %s not available (404), trying next", model)
                continue
            if resp.status_code in (429, 503):
                logger.warning("Gemini model %s unavailable (%d), trying next", model, resp.status_code)
                last_error = resp.status_code
                continue

            resp.raise_for_status()

            data = resp.json()
            text = _extract_text(data)
            result = _parse_json(text)

            if "songs" not in result or not isinstance(result["songs"], list):
                raise ValueError("Invalid AI response format")

            logger.info("AI playlist generated using model %s", model)
            return result

        raise requests.exceptions.HTTPError(
            f"All Gemini models unavailable (last status: {last_error})"
        )
