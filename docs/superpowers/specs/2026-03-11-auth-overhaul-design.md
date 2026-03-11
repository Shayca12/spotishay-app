# Authentication & User Management Overhaul

**Date**: 2026-03-11
**Status**: Draft
**Approach**: Minimal Secure Auth (Approach A) — extend existing JWT architecture

## Overview

Replace the hardcoded single-user login with a full registration + login system using email as the login identifier. Add input validation, rate limiting, and secure JWT secret handling. No email verification or password reset flows.

## User Model

MongoDB `users` collection schema:

```
{
  "email": string,          // unique, indexed, login identifier
  "password": string,       // PBKDF2:sha256 hash
  "display_name": string,   // optional, defaults to email prefix
  "created_at": datetime
}
```

- Unique index on `email` created via `create_index` (works on MongoDB/K8s)
- Emails normalized to lowercase before storage and lookup
- `username` field removed entirely
- Default `admin/admin` seed user removed — all users must register

## Backend API

### New Endpoint

**POST /api/auth/register**
- Body: `{ "email": string, "password": string, "display_name"?: string }`
- Validation:
  - `email`: valid format (regex), max 255 chars, unique
  - `password`: minimum 8 characters
  - `display_name`: max 50 chars, whitespace-trimmed (optional, defaults to email prefix)
- Returns: `{ "token": string }` (auto-login after registration)
- Errors: 400 (validation), 409 (email exists), 429 (rate limited)

### Modified Endpoints

**POST /api/auth/login**
- Body: `{ "email": string, "password": string }` (was `username` + `password`)
- Returns: `{ "token": string }`
- Errors: 400 (missing fields), 401 (invalid credentials), 429 (rate limited)

**GET /api/auth/me**
- Returns: `{ "id": string, "email": string, "display_name": string, "created_at": string }` (`created_at` serialized as ISO 8601, e.g. `"2026-03-11T14:30:00Z"`)
- Password field excluded from response (already done)

### Input Validation

All validation happens at the backend (security boundary):
- Email: validated with simple regex `^[^@]+@[^@]+\.[^@]+$`, max 255 chars, normalized to lowercase
- Password: min 8 chars, max 128 chars (prevent DoS via slow hashing of huge passwords)
- Display name: max 50 chars, stripped
- All string inputs sanitized (no HTML/script)

### Rate Limiting

In-memory dictionary keyed by client IP:

```python
# Structure
_attempts = {
    "ip_address": { "count": int, "window_start": float }
}
```

- **Login**: max 10 attempts per 15-minute window
- **Register**: max 5 attempts per 15-minute window
- Returns `429 Too Many Requests` with `retry_after` in response body
- Counter is NOT cleared on successful login (prevents attacker from resetting limit by logging into a known account)
- Stale entries ignored/cleaned on access
- Resets on server restart (acceptable for academic project)
- Implemented as a decorator: `@rate_limit(max_attempts=10, window_seconds=900)`

### JWT Changes

- Secret sourced exclusively from `JWT_SECRET` environment variable
- If env var missing: generate random secret at startup, log a warning
- Remove hardcoded `"super-secret-key-change-me"` fallback
- Token payload: `{ "user_id": str, "email": str, "display_name": str, "exp": datetime }`
- `get_current_user` must look up users by `_id` (from `payload["user_id"]`) instead of by username — this is a breaking change from the current username-based lookup

## Frontend

### Login Page (`Login.jsx`)

Toggle between Log In and Sign Up modes:

**Log In mode:**
- Email input
- Password input
- Submit button: "Log In"
- Link: "Don't have an account? Sign up"

**Sign Up mode:**
- Email input
- Display name input (optional)
- Password input
- Confirm password input
- Submit button: "Sign Up"
- Link: "Already have an account? Log in"

**Validation (frontend, for UX):**
- Email: basic format check
- Password: min 8 chars
- Confirm password: must match
- Inline error messages per field
- Handle 429 responses: show "Too many attempts. Please try again in X minutes."
- Remove "Default: admin / admin" hint

### Auth Context (`AuthContext.jsx`)

- Add `register(email, password, displayName)` method
- Update `login()` signature: `login(email, password)`
- Session restore unchanged (calls `/auth/me` on load)
- Logout unchanged (clear localStorage, reset state)

### Protected Routes (`App.jsx`)

- `PrivateRoute` already redirects unauthenticated users to `/login` — no changes needed
- Add: if user is already authenticated and visits `/login`, redirect to `/`

### UI Display

- TopBar and anywhere showing user identity: display `user.display_name` directly — the backend always populates this field (defaults to email prefix at registration time), so no frontend fallback logic needed

## Security

| Concern | Solution |
|---------|----------|
| Password storage | PBKDF2:sha256 via werkzeug (existing) |
| Plaintext passwords | Never stored; hashed at registration |
| JWT secret | Env var only; random fallback with warning |
| Brute force | In-memory rate limiting on login/register |
| Input injection | Backend validation + sanitization |
| Unauthorized access | `@jwt_required` decorator + frontend `PrivateRoute` |
| Token handling | localStorage + Authorization header + 401 auto-logout |

## Tests

Update and expand `test_auth.py`:

- **Registration**: success, duplicate email (409), invalid email format (400), short password (400)
- **Login**: success with email, wrong password (401), nonexistent email (401)
- **Rate limiting**: exceed limit returns 429 (mock time)
- **GET /me**: returns email, display_name, created_at; excludes password
- **Session**: valid token returns user, expired/invalid token returns 401

Remove `seed_default_user` from test fixtures — create users via registration in tests.

## Files Changed

### Backend
- `app/db/user_repo.py` — email-based lookups, unique index, remove seed
- `app/features/auth_service.py` — register method, email login, validation
- `app/routes/auth.py` — register endpoint, update login, rate limiting
- `app/routes/__init__.py` — review `jwt_required` decorator (depends on `get_current_user` which changes lookup method)
- `app/config.py` — JWT secret handling (env var, random fallback); `TestConfig` must set explicit `JWT_SECRET = "test-secret"`
- `app/__init__.py` — remove seed_user call, add index creation
- `tests/test_auth.py` — rewrite for email-based auth + new test cases
- `tests/conftest.py` — update fixtures

### Frontend
- `src/pages/Login.jsx` — toggle form, email fields, validation, remove hint
- `src/context/AuthContext.jsx` — register method, email-based login
- `src/App.jsx` — redirect authenticated users from /login
- `src/components/TopBar.jsx` — display_name instead of username

### New Files
- `app/utils/rate_limit.py` — rate limiting decorator
- `app/utils/validation.py` — input validation helpers
