import json
from types import SimpleNamespace

import pytest

from app.services.ai_service import (
    MAX_LOG_CHARS,
    AIServiceError,
    analyze_log_with_ai,
    build_prompt,
    parse_model_output,
)


class FakeClient:
    def __init__(self, response=None, error=None):
        self.response = response
        self.error = error
        self.calls = []

    def generate(self, **kwargs):
        self.calls.append(kwargs)
        if self.error:
            raise self.error
        return self.response


def test_parses_valid_answer():
    raw = json.dumps(
        {
            "detected_vulnerability": "SQL Injection",
            "severity": "critical",
            "description": "UNION SELECT in query string",
            "remediation_steps": ["Use parameterized queries", "Add a WAF rule"],
        }
    )
    analysis = analyze_log_with_ai("GET /?id=1 UNION SELECT", client=FakeClient(SimpleNamespace(response=raw)))

    assert analysis.detected_vulnerability == "SQL Injection"
    assert analysis.severity == "CRITICAL"
    assert analysis.remediation_steps == "Use parameterized queries\nAdd a WAF rule"


def test_accepts_dict_response_and_requests_json_format():
    client = FakeClient({"response": '{"detected_vulnerability": "None", "severity": "NONE"}'})
    analysis = analyze_log_with_ai("GET / 200", client=client)

    assert analysis.severity == "NONE"
    assert client.calls[0]["format"] == "json"
    assert client.calls[0]["options"]["num_ctx"] == 8192  # the default would cut long logs


def test_unknown_severity_is_normalized():
    assert parse_model_output('{"severity": "SUPER BAD"}').severity == "UNKNOWN"


@pytest.mark.parametrize("raw", ["not json", "[1, 2]", "   "])
def test_unusable_answers_raise(raw):
    with pytest.raises(AIServiceError):
        analyze_log_with_ai("log", client=FakeClient(SimpleNamespace(response=raw)))


def test_connection_error_raises_service_error():
    with pytest.raises(AIServiceError, match="Could not reach"):
        analyze_log_with_ai("log", client=FakeClient(error=ConnectionError("refused")))


def test_long_logs_are_truncated_in_prompt():
    prompt = build_prompt("A" * (MAX_LOG_CHARS + 500))
    assert "truncated" in prompt
    assert "A" * (MAX_LOG_CHARS + 1) not in prompt


def test_missing_model_gives_pull_instructions():
    class ModelNotFound(Exception):
        status_code = 404

    with pytest.raises(AIServiceError, match="not downloaded yet") as info:
        analyze_log_with_ai("log", client=FakeClient(error=ModelNotFound("model 'llama3' not found")))
    assert "ollama pull" in str(info.value)
