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
