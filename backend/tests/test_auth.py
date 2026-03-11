from tests.conftest import register_user


# --- Registration Tests ---

def test_register_success(client):
    response = register_user(client)
    assert response.status_code == 201
    assert "token" in response.get_json()


def test_register_with_display_name(client):
    response = register_user(client, display_name="John")
    assert response.status_code == 201
    token = response.get_json()["token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.get_json()["display_name"] == "John"


def test_register_default_display_name(client):
    response = register_user(client, email="alice@example.com")
    assert response.status_code == 201
    token = response.get_json()["token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.get_json()["display_name"] == "alice"


def test_register_duplicate_email(client):
    register_user(client)
    response = register_user(client)
    assert response.status_code == 409
    assert "already registered" in response.get_json()["error"].lower()


def test_register_invalid_email(client):
    response = register_user(client, email="not-an-email")
    assert response.status_code == 400
    assert "email" in response.get_json()["error"].lower()


def test_register_short_password(client):
    response = register_user(client, password="short")
    assert response.status_code == 400
    assert "8 characters" in response.get_json()["error"].lower()


def test_register_long_password(client):
    response = register_user(client, password="a" * 129)
    assert response.status_code == 400
    assert "128" in response.get_json()["error"]


def test_register_email_normalized_lowercase(client):
    response = register_user(client, email="Test@EXAMPLE.com")
    assert response.status_code == 201
    # Same email different case should fail
    response2 = register_user(client, email="test@example.com")
    assert response2.status_code == 409


# --- Login Tests ---

def test_login_success(client):
    register_user(client)
    response = client.post("/api/auth/login", json={"email": "test@example.com", "password": "password123"})
    assert response.status_code == 200
    assert "token" in response.get_json()


def test_login_wrong_password(client):
    register_user(client)
    response = client.post("/api/auth/login", json={"email": "test@example.com", "password": "wrongpass"})
    assert response.status_code == 401


def test_login_nonexistent_email(client):
    response = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "password123"})
    assert response.status_code == 401


def test_login_missing_fields(client):
    response = client.post("/api/auth/login", json={})
    assert response.status_code == 400


def test_login_email_case_insensitive(client):
    register_user(client, email="User@Example.com")
    response = client.post("/api/auth/login", json={"email": "user@example.com", "password": "password123"})
    assert response.status_code == 200


# --- /me Tests ---

def test_me_success(client, auth_headers):
    response = client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["email"] == "test@example.com"
    assert "display_name" in data
    assert "created_at" in data
    assert "password" not in data


def test_me_no_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_me_invalid_token(client):
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid-token"})
    assert response.status_code == 401


# --- Rate Limiting Tests ---

def test_login_rate_limit(client):
    register_user(client)
    for _ in range(10):
        client.post("/api/auth/login", json={"email": "test@example.com", "password": "wrong"})
    response = client.post("/api/auth/login", json={"email": "test@example.com", "password": "wrong"})
    assert response.status_code == 429
    assert "retry_after" in response.get_json()


def test_register_rate_limit(client):
    for i in range(5):
        register_user(client, email=f"user{i}@example.com")
    response = register_user(client, email="one-more@example.com")
    assert response.status_code == 429
