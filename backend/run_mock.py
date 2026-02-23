"""Run backend with mongomock - no real MongoDB needed."""
from unittest.mock import patch
import mongomock

with patch("app.db.connection.MongoClient", mongomock.MongoClient):
    from app import create_app

    app = create_app()
    app.run(host="0.0.0.0", port=5001, debug=True)
