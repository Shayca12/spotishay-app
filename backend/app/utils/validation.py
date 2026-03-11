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
