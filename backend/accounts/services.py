from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from rest_framework.exceptions import AuthenticationFailed, ValidationError

from .models import User


def register_user(*, username: str, password: str, display_name: str) -> User:
    validate_password(password)
    return User.objects.create_user(
        username=username,
        password=password,
        display_name=display_name,
    )


def login_user(request, *, username: str, password: str) -> User:
    user = authenticate(request, username=username.strip().lower(), password=password)
    if user is None:
        raise AuthenticationFailed("Invalid username or password.")
    if not user.is_active:
        raise AuthenticationFailed("This account is disabled.")
    login(request, user)
    return user


def logout_user(request) -> None:
    logout(request)


def update_profile(user: User, *, display_name: str) -> User:
    user.display_name = display_name.strip()
    user.save(update_fields=["display_name", "updated_at"])
    return user


def change_password(request, *, current_password: str, new_password: str) -> None:
    user = request.user
    if not user.check_password(current_password):
        raise ValidationError({"current_password": "Current password is incorrect."})
    validate_password(new_password, user)
    user.set_password(new_password)
    user.save(update_fields=["password", "updated_at"])
    update_session_auth_hash(request, user)
