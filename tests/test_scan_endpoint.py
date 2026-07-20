import json
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.models.scan_history import ScanHistory
from main import app


class ScanUploadTests(unittest.TestCase):
    def setUp(self) -> None:
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()
        Base.metadata.drop_all(bind=engine)

    def test_scan_upload_persists_history(self) -> None:
        ai_payload = {
            "detected_vulnerability": "Brute Force",
            "severity": "HIGH",
            "description": "Multiple failed login attempts were detected.",
            "remediation_steps": "Enable rate limiting and MFA.",
        }
        ai_result = json.dumps(ai_payload)

        with patch("main.analyze_log_with_ai", return_value=ai_result) as mock_ai:
            response = self.client.post(
                "/scan",
                files={"file": ("server_error.log", b"error line 1\nerror line 2\n", "text/plain")},
            )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["filename"], "server_error.log")
        self.assertIn("scan_id", data)
        self.assertEqual(data["analysis"], ai_payload)
        self.assertEqual(mock_ai.call_count, 1)

        with SessionLocal() as session:
            saved_scan = session.query(ScanHistory).first()
            self.assertIsNotNone(saved_scan)
            self.assertEqual(saved_scan.ai_result, ai_result)


if __name__ == "__main__":
    unittest.main()
