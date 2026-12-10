from unittest.mock import patch

import pytest

from app.schemas import Analysis
from app.services.ai_service import AIServiceError
from tests.conftest import register_and_login

AI = "app.routers.scans.analyze_log_with_ai"

BRUTE_FORCE = Analysis(
    detected_vulnerability="Brute Force",
    severity="HIGH",
    description="Multiple failed login attempts were detected.",
    remediation_steps="Enable rate limiting and MFA.",
)

LOG = b"Failed password for root from 10.0.0.5\nFailed password for root from 10.0.0.5\n"


@pytest.fixture()
def api(client, auth_headers):
    """Test client already logged in as alice."""
    client.headers.update(auth_headers)
    return client


def upload(client, name="auth.log", content=LOG, mime="text/plain"):
    return client.post("/scan", files={"file": (name, content, mime)})


def test_health(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_scan_returns_analysis_and_persists_it(api):
    with patch(AI, return_value=BRUTE_FORCE) as mock_ai:
        response = upload(api)

    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "auth.log"
    assert data["secure_filename"].endswith(".log")
    assert data["analysis"]["severity"] == "HIGH"
    mock_ai.assert_called_once_with(LOG.decode())

    detail = api.get(f"/scans/{data['scan_id']}").json()
    assert detail["log_content"] == LOG.decode()
    assert detail["analysis"]["detected_vulnerability"] == "Brute Force"


def test_history_lists_newest_first(api):
    with patch(AI, return_value=BRUTE_FORCE):
        first = upload(api, name="first.log").json()["scan_id"]
        second = upload(api, name="second.log").json()["scan_id"]

    scans = api.get("/scans").json()
    assert [s["id"] for s in scans] == [second, first]
    assert "log_content" not in scans[0]


def test_ai_unavailable_returns_503_and_saves_nothing(api):
    with patch(AI, side_effect=AIServiceError("Ollama is down")):
        response = upload(api)

    assert response.status_code == 503
    assert response.json()["detail"] == "Ollama is down"
    assert api.get("/scans").json() == []


def test_rejects_binary_file_renamed_to_log(api):
    with patch(AI) as mock_ai:
        response = upload(api, name="evil.log", content=b"\x89PNG\r\n\x1a\nrest", mime="text/plain")

    assert response.status_code == 400
    mock_ai.assert_not_called()


def test_rejects_disallowed_extension(api):
    response = upload(api, name="script.exe", content=b"hello", mime="application/octet-stream")
    assert response.status_code == 400
    assert "not allowed" in response.json()["detail"]


def test_rejects_empty_file(api):
    response = upload(api, content=b"")
    assert response.status_code == 400


def test_filename_is_sanitized(api):
    with patch(AI, return_value=BRUTE_FORCE):
        response = upload(api, name="../../etc/<script>.log")

    assert response.status_code == 200
    assert response.json()["filename"] == "etcscript.log"


def test_delete_scan(api):
    with patch(AI, return_value=BRUTE_FORCE):
        scan_id = upload(api).json()["scan_id"]

    assert api.delete(f"/scans/{scan_id}").status_code == 204
    assert api.get(f"/scans/{scan_id}").status_code == 404
    assert api.delete(f"/scans/{scan_id}").status_code == 404


def test_history_survives_restart(api):
    with patch(AI, return_value=BRUTE_FORCE):
        upload(api)

    from app.database import init_db

    init_db()  # what happens on every server start
    assert len(api.get("/scans").json()) == 1


def test_scans_require_login(client):
    assert client.get("/scans").status_code == 401
    assert upload(client).status_code == 401


def test_users_only_see_their_own_scans(client):
    alice = register_and_login(client, "alice")
    bob = register_and_login(client, "bob")

    with patch(AI, return_value=BRUTE_FORCE):
        scan_id = client.post("/scan", files={"file": ("a.log", LOG, "text/plain")}, headers=alice).json()["scan_id"]

    assert client.get("/scans", headers=bob).json() == []
    assert client.get(f"/scans/{scan_id}", headers=bob).status_code == 404
    assert client.delete(f"/scans/{scan_id}", headers=bob).status_code == 404
    assert client.get(f"/scans/{scan_id}", headers=alice).status_code == 200


def test_rejects_file_over_size_limit_while_reading(api):
    from app.security import MAX_FILE_SIZE_BYTES

    with patch(AI) as mock_ai:
        response = upload(api, content=b"a" * (MAX_FILE_SIZE_BYTES + 1))

    assert response.status_code == 413
    mock_ai.assert_not_called()
