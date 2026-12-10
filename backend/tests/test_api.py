from unittest.mock import patch

from app.schemas import Analysis
from app.services.ai_service import AIServiceError

BRUTE_FORCE = Analysis(
    detected_vulnerability="Brute Force",
    severity="HIGH",
    description="Multiple failed login attempts were detected.",
    remediation_steps="Enable rate limiting and MFA.",
)

LOG = b"Failed password for root from 10.0.0.5\nFailed password for root from 10.0.0.5\n"


def upload(client, name="auth.log", content=LOG, mime="text/plain"):
    return client.post("/scan", files={"file": (name, content, mime)})


def test_health(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_scan_returns_analysis_and_persists_it(client):
    with patch("main.analyze_log_with_ai", return_value=BRUTE_FORCE) as mock_ai:
        response = upload(client)

    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "auth.log"
    assert data["secure_filename"].endswith(".log")
    assert data["analysis"]["severity"] == "HIGH"
    mock_ai.assert_called_once_with(LOG.decode())

    detail = client.get(f"/scans/{data['scan_id']}").json()
    assert detail["log_content"] == LOG.decode()
    assert detail["analysis"]["detected_vulnerability"] == "Brute Force"


def test_history_lists_newest_first(client):
    with patch("main.analyze_log_with_ai", return_value=BRUTE_FORCE):
        first = upload(client, name="first.log").json()["scan_id"]
        second = upload(client, name="second.log").json()["scan_id"]

    scans = client.get("/scans").json()
    assert [s["id"] for s in scans] == [second, first]
    assert "log_content" not in scans[0]


def test_ai_unavailable_returns_503_and_saves_nothing(client):
    with patch("main.analyze_log_with_ai", side_effect=AIServiceError("Ollama is down")):
        response = upload(client)

    assert response.status_code == 503
    assert response.json()["detail"] == "Ollama is down"
    assert client.get("/scans").json() == []


def test_rejects_binary_file_renamed_to_log(client):
    with patch("main.analyze_log_with_ai") as mock_ai:
        response = upload(client, name="evil.log", content=b"\x89PNG\r\n\x1a\nrest", mime="text/plain")

    assert response.status_code == 400
    mock_ai.assert_not_called()


def test_rejects_disallowed_extension(client):
    response = upload(client, name="script.exe", content=b"hello", mime="application/octet-stream")
    assert response.status_code == 400
    assert "not allowed" in response.json()["detail"]


def test_rejects_empty_file(client):
    response = upload(client, content=b"")
    assert response.status_code == 400


def test_filename_is_sanitized(client):
    with patch("main.analyze_log_with_ai", return_value=BRUTE_FORCE):
        response = upload(client, name="../../etc/<script>.log")

    assert response.status_code == 200
    assert response.json()["filename"] == "etcscript.log"


def test_delete_scan(client):
    with patch("main.analyze_log_with_ai", return_value=BRUTE_FORCE):
        scan_id = upload(client).json()["scan_id"]

    assert client.delete(f"/scans/{scan_id}").status_code == 204
    assert client.get(f"/scans/{scan_id}").status_code == 404
    assert client.delete(f"/scans/{scan_id}").status_code == 404


def test_history_survives_restart(client):
    with patch("main.analyze_log_with_ai", return_value=BRUTE_FORCE):
        upload(client)

    from app.database import init_db

    init_db()  # what happens on every server start
    assert len(client.get("/scans").json()) == 1
