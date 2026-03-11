import pytest
import mongomock
import mongomock.gridfs
from unittest.mock import patch
from app import create_app
from app.config import TestConfig
from app.utils.rate_limit import reset_rate_limits

mongomock.gridfs.enable_gridfs_integration()


@pytest.fixture(autouse=True)
def mock_mongo():
    client = mongomock.MongoClient()
    with patch("app.db.connection.MongoClient", return_value=client):
        yield client
    client.close()


@pytest.fixture
def app(mock_mongo):
    app = create_app(TestConfig)
    yield app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture(autouse=True)
def clear_rate_limits():
    """Reset rate limits between tests."""
    reset_rate_limits()
    yield
    reset_rate_limits()


def register_user(client, email="test@example.com", password="password123", display_name=None):
    """Helper to register a user and return the response."""
    data = {"email": email, "password": password}
    if display_name:
        data["display_name"] = display_name
    return client.post("/api/auth/register", json=data)


@pytest.fixture
def auth_token(client):
    response = register_user(client)
    return response.get_json()["token"]


@pytest.fixture
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}
