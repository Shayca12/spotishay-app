import pytest
import mongomock
from unittest.mock import patch
from app import create_app
from app.config import TestConfig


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


@pytest.fixture
def auth_token(client):
    response = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "admin"},
    )
    return response.get_json()["token"]


@pytest.fixture
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}
