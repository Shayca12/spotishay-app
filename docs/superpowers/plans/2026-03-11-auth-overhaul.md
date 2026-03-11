# Auth Overhaul Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace hardcoded admin/admin login with full email-based registration + login, add input validation, rate limiting, and secure JWT handling.

**Architecture:** Extend existing Flask + JWT + MongoDB stack. Add validation helpers and rate limiting as new utility modules. Update user model from username to email. Frontend login page toggles between login/signup modes.

**Tech Stack:** Flask, PyJWT, werkzeug, MongoDB (on K8s), React 18, Vite, axios

**Spec:** `docs/superpowers/specs/2026-03-11-auth-overhaul-design.md`

---

## File Structure

### New Files
- `backend/app/utils/__init__.py` — empty, makes utils a package
- `backend/app/utils/validation.py` — email/password validation helpers
- `backend/app/utils/rate_limit.py` — in-memory rate limiting decorator

### Modified Files
- `backend/app/config.py` — JWT secret from env var, random fallback, TestConfig secret
- `backend/app/db/user_repo.py` — email-based lookups, unique index, remove seed, add created_at
- `backend/app/models/__init__.py` — datetime serialization in serialize_doc
- `backend/app/features/auth_service.py` — register method, email login, user lookup by _id
- `backend/app/routes/auth.py` — register endpoint, update login to email, rate limiting
- `backend/app/routes/__init__.py` — no code change needed (jwt_required calls get_current_user which we update)
- `backend/app/__init__.py` — remove seed_user, add email index creation
- `backend/tests/conftest.py` — register-based fixtures instead of seed user
- `backend/tests/test_auth.py` — full rewrite for email-based auth
- `frontend/src/context/AuthContext.jsx` — register method, email-based login
- `frontend/src/pages/Login.jsx` — toggle login/signup, email fields, validation
- `frontend/src/App.jsx` — redirect authenticated users from /login
- `frontend/src/components/TopBar.jsx` — display_name instead of username

---

## Chunk 1: Backend Foundation

### Task 1: Config and Validation Utils

**Files:**
- Modify: `backend/app/config.py`
- Create: `backend/app/utils/__init__.py`
- Create: `backend/app/utils/validation.py`

- [ ] **Step 1: Update Config to use env-var JWT secret with random fallback**

In `backend/app/config.py`, replace the entire file:

```python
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
```

- [ ] **Step 2: Create utils package with validation module**

Create `backend/app/utils/__init__.py` (empty file).

Create `backend/app/utils/validation.py`:

```python
import re

EMAIL_REGEX = re.compile(r"^[^@]+@[^@]+\.[^@]+$")


def validate_email(email):
    """Validate email format. Returns error string or None."""
    if not email or not isinstance(email, str):
        return "Email is required"
    email = email.strip()
    if len(email) > 255:
        return "Email must be 255 characters or less"
    if not EMAIL_REGEX.match(email):
        return "Invalid email format"
    return None


def validate_password(password):
    """Validate password. Returns error string or None."""
    if not password or not isinstance(password, str):
        return "Password is required"
    if len(password) < 8:
        return "Password must be at least 8 characters"
    if len(password) > 128:
        return "Password must be 128 characters or less"
    return None


def validate_display_name(name):
    """Validate optional display name. Returns error string or None."""
    if name is None:
        return None
    if not isinstance(name, str):
        return "Display name must be a string"
    if len(name.strip()) > 50:
        return "Display name must be 50 characters or less"
    return None


def sanitize_string(value):
    """Strip HTML tags from a string."""
    if not isinstance(value, str):
        return value
    return re.sub(r"<[^>]*>", "", value).strip()
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/config.py backend/app/utils/__init__.py backend/app/utils/validation.py
git commit -m "feat(auth): add config JWT secret handling and validation utils"
```

---

### Task 2: Rate Limiting Decorator

**Files:**
- Create: `backend/app/utils/rate_limit.py`

- [ ] **Step 1: Create rate_limit module**

Create `backend/app/utils/rate_limit.py`:

```python
import time
from functools import wraps
from flask import request, jsonify

# In-memory store: { "key_prefix:ip": { "count": int, "window_start": float } }
_attempts = {}


def _cleanup_stale(window_seconds):
    """Remove entries older than the window."""
    now = time.time()
    stale = [k for k, data in _attempts.items() if now - data["window_start"] > window_seconds]
    for k in stale:
        del _attempts[k]


def rate_limit(max_attempts, window_seconds, key_prefix="default"):
    """Decorator that rate-limits by client IP, namespaced by key_prefix."""
    def decorator(f):
        @wraps(f)
        def wrapped(*args, **kwargs):
            ip = request.remote_addr or "unknown"
            rate_key = f"{key_prefix}:{ip}"
            now = time.time()

            _cleanup_stale(window_seconds)

            entry = _attempts.get(rate_key)
            if entry:
                elapsed = now - entry["window_start"]
                if elapsed < window_seconds:
                    if entry["count"] >= max_attempts:
                        retry_after = int(window_seconds - elapsed)
                        return jsonify({
                            "error": "Too many attempts",
                            "retry_after": retry_after,
                        }), 429
                    entry["count"] += 1
                else:
                    _attempts[rate_key] = {"count": 1, "window_start": now}
            else:
                _attempts[rate_key] = {"count": 1, "window_start": now}

            return f(*args, **kwargs)
        return wrapped
    return decorator


def reset_rate_limits():
    """Clear all rate limit data. Used in tests."""
    _attempts.clear()
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/utils/rate_limit.py
git commit -m "feat(auth): add in-memory rate limiting decorator"
```

---

### Task 3: User Repo — Email-Based Model

**Files:**
- Modify: `backend/app/db/user_repo.py`
- Modify: `backend/app/models/__init__.py`

- [ ] **Step 1: Rewrite user_repo.py for email-based model**

Replace entire `backend/app/db/user_repo.py`:

```python
import datetime
from bson import ObjectId
from werkzeug.security import generate_password_hash
from app.db.connection import get_db


class UserRepo:
    @staticmethod
    def collection():
        return get_db()["users"]

    @staticmethod
    def ensure_indexes():
        UserRepo.collection().create_index("email", unique=True)

    @staticmethod
    def find_by_email(email):
        return UserRepo.collection().find_one({"email": email.lower()})

    @staticmethod
    def find_by_id(user_id):
        return UserRepo.collection().find_one({"_id": ObjectId(user_id)})

    @staticmethod
    def create_user(email, password, display_name=None):
        email = email.lower().strip()
        if not display_name or not display_name.strip():
            display_name = email.split("@")[0]
        else:
            display_name = display_name.strip()

        user = {
            "email": email,
            "password": generate_password_hash(password, method="pbkdf2:sha256"),
            "display_name": display_name,
            "created_at": datetime.datetime.now(datetime.UTC),
        }
        result = UserRepo.collection().insert_one(user)
        user["_id"] = result.inserted_id
        return user
```

- [ ] **Step 2: Update serialize_doc to handle datetime**

In `backend/app/models/__init__.py`, replace the entire file:

```python
import datetime


def serialize_doc(doc):
    if doc is None:
        return None
    doc = dict(doc)
    if "_id" in doc:
        doc["id"] = str(doc.pop("_id"))
    for key, value in doc.items():
        if isinstance(value, datetime.datetime):
            # Always use Z suffix for UTC datetimes
            iso = value.isoformat()
            if iso.endswith("+00:00"):
                iso = iso[:-6]
            doc[key] = iso + "Z"
    return doc


def serialize_docs(docs):
    return [serialize_doc(doc) for doc in docs]
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/db/user_repo.py backend/app/models/__init__.py
git commit -m "feat(auth): email-based user repo with datetime serialization"
```

---

### Task 4: Auth Service — Register + Email Login + ID Lookup

**Files:**
- Modify: `backend/app/features/auth_service.py`

- [ ] **Step 1: Rewrite auth_service.py**

Replace entire `backend/app/features/auth_service.py`:

```python
import jwt
import datetime
from werkzeug.security import check_password_hash
from flask import current_app
from app.db.user_repo import UserRepo
from app.models import serialize_doc
from app.utils.validation import validate_email, validate_password, validate_display_name, sanitize_string


class AuthService:
    @staticmethod
    def register(email, password, display_name=None):
        """Register a new user. Returns (token, None) on success, (None, error_dict) on failure."""
        email = sanitize_string(email) if email else email
        display_name = sanitize_string(display_name) if display_name else display_name

        err = validate_email(email)
        if err:
            return None, {"error": err}, 400

        err = validate_password(password)
        if err:
            return None, {"error": err}, 400

        err = validate_display_name(display_name)
        if err:
            return None, {"error": err}, 400

        if UserRepo.find_by_email(email):
            return None, {"error": "Email already registered"}, 409

        user = UserRepo.create_user(email, password, display_name)
        token = AuthService._generate_token(user)
        return token, None, None

    @staticmethod
    def login(email, password):
        """Authenticate user. Returns token or None."""
        if not email or not password:
            return None
        email = email.lower().strip()
        user = UserRepo.find_by_email(email)
        if not user or not check_password_hash(user["password"], password):
            return None
        return AuthService._generate_token(user)

    @staticmethod
    def _generate_token(user):
        return jwt.encode(
            {
                "user_id": str(user["_id"]),
                "email": user["email"],
                "display_name": user.get("display_name", ""),
                "exp": datetime.datetime.now(datetime.UTC) + datetime.timedelta(days=7),
            },
            current_app.config["JWT_SECRET"],
            algorithm="HS256",
        )

    @staticmethod
    def decode_token(token):
        try:
            return jwt.decode(
                token,
                current_app.config["JWT_SECRET"],
                algorithms=["HS256"],
            )
        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
            return None

    @staticmethod
    def get_current_user(token):
        payload = AuthService.decode_token(token)
        if not payload:
            return None
        user = UserRepo.find_by_id(payload["user_id"])
        if not user:
            return None
        serialized = serialize_doc(user)
        serialized.pop("password", None)
        return serialized
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/features/auth_service.py
git commit -m "feat(auth): auth service with register, email login, and ID-based lookup"
```

---

### Task 5: Auth Routes — Register Endpoint + Rate Limiting

**Files:**
- Modify: `backend/app/routes/auth.py`

- [ ] **Step 1: Rewrite auth routes**

Replace entire `backend/app/routes/auth.py`:

```python
from flask import Blueprint, request, jsonify
from app.features.auth_service import AuthService
from app.routes import jwt_required
from app.utils.rate_limit import rate_limit

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
@rate_limit(max_attempts=5, window_seconds=900, key_prefix="register")
def register():
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body required"}), 400

    token, error, status = AuthService.register(
        email=data.get("email"),
        password=data.get("password"),
        display_name=data.get("display_name"),
    )

    if error:
        return jsonify(error), status

    return jsonify({"token": token}), 201


@auth_bp.route("/login", methods=["POST"])
@rate_limit(max_attempts=10, window_seconds=900, key_prefix="login")
def login():
    data = request.get_json()
    if not data or not data.get("email") or not data.get("password"):
        return jsonify({"error": "Email and password required"}), 400

    token = AuthService.login(data["email"], data["password"])
    if not token:
        return jsonify({"error": "Invalid credentials"}), 401

    return jsonify({"token": token})


@auth_bp.route("/me", methods=["GET"])
@jwt_required
def me():
    return jsonify(request.current_user)
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/routes/auth.py
git commit -m "feat(auth): register endpoint with rate limiting on login and register"
```

---

### Task 6: App Init — Remove Seed, Add Index

**Files:**
- Modify: `backend/app/__init__.py`

- [ ] **Step 1: Update app factory**

Replace entire `backend/app/__init__.py`:

```python
from flask import Flask
from flask_cors import CORS
from app.config import Config
from app.db.connection import init_db, close_db


def create_app(config=None):
    app = Flask(__name__)

    app.config.from_object(config or Config)
    app.config["JWT_SECRET"] = app.config.get("JWT_SECRET", Config.JWT_SECRET)
    app.config["MUSIC_FOLDER"] = app.config.get("MUSIC_FOLDER", Config.MUSIC_FOLDER)

    CORS(app)

    init_db(app.config["MONGO_URI"], app.config.get("MONGO_DB", "spotishay"))

    with app.app_context():
        from app.db.user_repo import UserRepo
        UserRepo.ensure_indexes()

    from app.routes.auth import auth_bp
    from app.routes.songs import songs_bp
    from app.routes.playlists import playlists_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(songs_bp)
    app.register_blueprint(playlists_bp)

    @app.teardown_appcontext
    def shutdown(exception=None):
        pass

    return app
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/__init__.py
git commit -m "feat(auth): remove seed user, add email index on startup"
```

---

### Task 7: Backend Tests — Full Rewrite

**Files:**
- Modify: `backend/tests/conftest.py`
- Modify: `backend/tests/test_auth.py`

- [ ] **Step 1: Update test fixtures**

Replace entire `backend/tests/conftest.py`:

```python
import pytest
import mongomock
from unittest.mock import patch
from app import create_app
from app.config import TestConfig
from app.utils.rate_limit import reset_rate_limits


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
```

- [ ] **Step 2: Rewrite test_auth.py**

Replace entire `backend/tests/test_auth.py`:

```python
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
```

- [ ] **Step 3: Run all tests**

```bash
cd backend && python -m pytest tests/ -v
```

Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add backend/tests/conftest.py backend/tests/test_auth.py
git commit -m "test(auth): rewrite auth tests for email-based registration and login"
```

---

## Chunk 2: Frontend

### Task 8: Auth Context — Register + Email Login

**Files:**
- Modify: `frontend/src/context/AuthContext.jsx`

- [ ] **Step 1: Update AuthContext**

Replace entire `frontend/src/context/AuthContext.jsx`:

```jsx
import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      api.get('/auth/me')
        .then((res) => setUser(res.data))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    localStorage.setItem('token', res.data.token)
    const me = await api.get('/auth/me')
    setUser(me.data)
  }

  const register = async (email, password, displayName) => {
    const res = await api.post('/auth/register', {
      email,
      password,
      display_name: displayName || undefined,
    })
    localStorage.setItem('token', res.data.token)
    const me = await api.get('/auth/me')
    setUser(me.data)
  }

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/context/AuthContext.jsx
git commit -m "feat(auth): add register method and email-based login to AuthContext"
```

---

### Task 9: Login Page — Toggle Login/Signup with Validation

**Files:**
- Modify: `frontend/src/pages/Login.jsx`

- [ ] **Step 1: Rewrite Login.jsx with toggle form**

Replace entire `frontend/src/pages/Login.jsx`:

```jsx
import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, register, user } = useAuth()
  const navigate = useNavigate()
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  if (user) return <Navigate to="/" />

  const validateForm = () => {
    const errs = {}
    if (!email.trim()) {
      errs.email = 'Email is required'
    } else if (!/^[^@]+@[^@]+\.[^@]+$/.test(email.trim())) {
      errs.email = 'Invalid email format'
    }
    if (!password) {
      errs.password = 'Password is required'
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters'
    }
    if (isSignUp && password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    if (!validateForm()) return

    setLoading(true)
    try {
      if (isSignUp) {
        await register(email.trim(), password, displayName.trim() || undefined)
      } else {
        await login(email.trim(), password)
      }
      navigate('/')
    } catch (err) {
      const res = err.response
      if (res?.status === 429) {
        const retryMin = Math.ceil((res.data?.retry_after || 900) / 60)
        setServerError(`Too many attempts. Please try again in ${retryMin} minutes.`)
      } else if (res?.data?.error) {
        setServerError(res.data.error)
      } else {
        setServerError(isSignUp ? 'Registration failed' : 'Invalid email or password')
      }
    } finally {
      setLoading(false)
    }
  }

  const switchMode = () => {
    setIsSignUp(!isSignUp)
    setErrors({})
    setServerError('')
    setConfirmPassword('')
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <svg width="50" height="50" viewBox="0 0 24 24" fill="#1db954" style={{ marginBottom: 16 }}>
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
        <h1 style={styles.logo}>Spotishay</h1>
        <p style={styles.subtitle}>{isSignUp ? 'Create your account' : 'Log in to continue'}</p>

        {serverError && <div style={styles.error}>{serverError}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                ...styles.input,
                borderColor: errors.email ? '#f15e6c' : '#444',
              }}
            />
            {errors.email && <span style={styles.fieldError}>{errors.email}</span>}
          </div>

          {isSignUp && (
            <div style={styles.field}>
              <label style={styles.label}>Display Name <span style={{ color: '#6a6a6a', fontWeight: 400 }}>(optional)</span></label>
              <input
                type="text"
                placeholder="How should we call you?"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                style={styles.input}
              />
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              placeholder={isSignUp ? 'At least 8 characters' : 'Password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                ...styles.input,
                borderColor: errors.password ? '#f15e6c' : '#444',
              }}
            />
            {errors.password && <span style={styles.fieldError}>{errors.password}</span>}
          </div>

          {isSignUp && (
            <div style={styles.field}>
              <label style={styles.label}>Confirm Password</label>
              <input
                type="password"
                placeholder="Repeat your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{
                  ...styles.input,
                  borderColor: errors.confirmPassword ? '#f15e6c' : '#444',
                }}
              />
              {errors.confirmPassword && <span style={styles.fieldError}>{errors.confirmPassword}</span>}
            </div>
          )}

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? (isSignUp ? 'Creating account...' : 'Logging in...') : (isSignUp ? 'Sign Up' : 'Log In')}
          </button>
        </form>

        <p style={styles.switchText}>
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}
          {' '}
          <span onClick={switchMode} style={styles.switchLink}>
            {isSignUp ? 'Log in' : 'Sign up'}
          </span>
        </p>
      </div>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(180deg, #1a1a1a 0%, #121212 100%)',
  },
  card: {
    background: '#1e1e1e',
    borderRadius: 12,
    padding: '48px 40px',
    width: 380,
    textAlign: 'center',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  logo: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 700,
    margin: '0 0 8px',
  },
  subtitle: {
    color: '#b3b3b3',
    margin: '0 0 32px',
    fontSize: 14,
  },
  error: {
    color: '#f15e6c',
    background: 'rgba(241, 94, 108, 0.1)',
    borderRadius: 4,
    padding: '10px 16px',
    margin: '0 0 16px',
    fontSize: 14,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    textAlign: 'left',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
  },
  input: {
    background: '#2a2a2a',
    border: '1px solid #444',
    borderRadius: 4,
    padding: '14px 16px',
    color: '#fff',
    fontSize: 14,
    outline: 'none',
    transition: 'border-color 0.15s',
  },
  fieldError: {
    color: '#f15e6c',
    fontSize: 12,
  },
  button: {
    background: '#1db954',
    color: '#000',
    border: 'none',
    borderRadius: 24,
    padding: '14px',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 8,
    transition: 'background 0.15s, transform 0.1s',
  },
  switchText: {
    color: '#b3b3b3',
    fontSize: 13,
    marginTop: 24,
  },
  switchLink: {
    color: '#fff',
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'underline',
  },
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/Login.jsx
git commit -m "feat(auth): login page with toggle signup, validation, and rate limit handling"
```

---

### Task 10: App.jsx + TopBar — Redirect + Display Name

**Files:**
- Modify: `frontend/src/App.jsx`
- Modify: `frontend/src/components/TopBar.jsx`

- [ ] **Step 1: Add redirect for authenticated users visiting /login**

In `frontend/src/App.jsx`, add `Navigate` to the import (it's already imported) and wrap the login route:

Replace:
```jsx
<Route path="/login" element={<Login />} />
```

With:
```jsx
<Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
```

Add `PublicRoute` component after `PrivateRoute`:

```jsx
function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  return user ? <Navigate to="/" /> : children
}
```

Note: `Login.jsx` already has `if (user) return <Navigate to="/" />`, but `PublicRoute` is the proper pattern. Either works — use `PublicRoute` in `App.jsx` and remove the redirect from `Login.jsx` to keep auth logic centralized. If keeping both is simpler during implementation, that's also fine (they're idempotent).

- [ ] **Step 2: Update TopBar to use display_name**

In `frontend/src/components/TopBar.jsx`, replace the two references to `username`:

Replace line 86:
```jsx
{user?.username?.[0]?.toUpperCase() || 'U'}
```
With:
```jsx
{user?.display_name?.[0]?.toUpperCase() || 'U'}
```

Replace line 88:
```jsx
<span style={{ fontSize: 13, fontWeight: 600 }}>{user?.username}</span>
```
With:
```jsx
<span style={{ fontSize: 13, fontWeight: 600 }}>{user?.display_name}</span>
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/App.jsx frontend/src/components/TopBar.jsx
git commit -m "feat(auth): add PublicRoute redirect and display_name in TopBar"
```

---

### Task 11: Final Verification

- [ ] **Step 1: Run backend tests**

```bash
cd backend && python -m pytest tests/ -v
```

Expected: All tests pass.

- [ ] **Step 2: Check frontend builds**

```bash
cd frontend && npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 3: Final commit of all changes (if any remaining)**

If tests or build revealed issues and fixes were made, commit those fixes.

```bash
git add -A && git commit -m "fix(auth): address issues found during verification"
```

- [ ] **Step 4: Push to remote**

```bash
git push
```
