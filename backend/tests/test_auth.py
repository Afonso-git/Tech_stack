from datetime import timedelta

import jwt

from app.auth import create_access_token
from app.config import settings


def register(client, username="alice", email="alice@example.com", password="correct-horse-1"):
    return client.post("/auth/register", json={"username": username, "email": email, "password": password})


def login(client, username="alice", password="correct-horse-1"):
    return client.post("/auth/login", data={"username": username, "password": password})


def test_register_returns_public_user(client):
    response = register(client, username="Alice")

    assert response.status_code == 201
    body = response.json()
    assert body["username"] == "alice"  # stored in lower case
    assert body["email"] == "alice@example.com"
    assert "password" not in str(body) and "hashed" not in str(body)


def test_password_is_hashed_with_argon2(client):
    from app.database import SessionLocal
    from app.models.scan_history import User

    register(client)
    with SessionLocal() as session:
        user = session.query(User).one()
    assert user.hashed_password.startswith("$argon2")


def test_duplicate_username_or_email_is_rejected(client):
    register(client)
    assert register(client, email="other@example.com").status_code == 409
    assert register(client, username="other").status_code == 409


def test_register_validates_input(client):
    assert register(client, password="short").status_code == 422
    assert register(client, username="a").status_code == 422
    assert register(client, username="bad name!").status_code == 422
    assert register(client, email="not-an-email").status_code == 422


def test_login_with_username_or_email(client):
    register(client)
    assert login(client).status_code == 200
    assert login(client, username="alice@example.com").json()["token_type"] == "bearer"


def test_login_with_wrong_password_or_unknown_user(client):
    register(client)
    assert login(client, password="wrong-password").status_code == 401
    assert login(client, username="nobody").status_code == 401


def test_me_returns_current_user(client):
    register(client)
    token = login(client).json()["access_token"]

    response = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["username"] == "alice"


def test_me_rejects_missing_invalid_and_expired_tokens(client):
    register(client)
    user_id = client.get(
        "/auth/me", headers={"Authorization": f"Bearer {login(client).json()['access_token']}"}
    ).json()["id"]

    expired = create_access_token(user_id, expires_delta=timedelta(minutes=-1))
    forged = jwt.encode(
        {"sub": str(user_id)}, "a-different-secret-that-is-long-enough-for-hs256", algorithm=settings.jwt_algorithm
    )

    assert client.get("/auth/me").status_code == 401
    for token in ["garbage", expired, forged]:
        assert client.get("/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_token_for_deleted_user_is_rejected(client):
    token = create_access_token(999)
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
