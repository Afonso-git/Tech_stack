import pytest

from app.schemas import Analysis
from app.services.ai_service import AIServiceError
from evaluate import SAMPLES_DIR, evaluate, grade, to_markdown, to_recordings

SQLI = {"attack": "sql injection", "keywords": ["sql"], "min_severity": "HIGH"}
CLEAN = {"attack": None, "keywords": [], "min_severity": None}


def test_attack_needs_name_and_severity():
    assert grade(SQLI, Analysis(detected_vulnerability="SQL Injection", severity="CRITICAL"))
    assert not grade(SQLI, Analysis(detected_vulnerability="SQL Injection", severity="MEDIUM"))
    assert not grade(SQLI, Analysis(detected_vulnerability="Brute Force", severity="HIGH"))


def test_clean_log_passes_only_at_low_severity():
    assert grade(CLEAN, Analysis(detected_vulnerability="None", severity="NONE"))
    assert grade(CLEAN, Analysis(detected_vulnerability="None", severity="LOW"))
    assert not grade(CLEAN, Analysis(detected_vulnerability="Brute Force", severity="HIGH"))


def test_every_sample_listed_in_expected_json_exists():
    results = evaluate(analyze=lambda _: Analysis(severity="NONE"))
    assert len(results) == 6
    assert all((SAMPLES_DIR / r.sample).exists() for r in results)


def test_perfect_model_passes_everything():
    answers = {
        "UNION%20SELECT": ("SQL Injection", "CRITICAL"),
        "<script>": ("Cross-Site Scripting (XSS)", "HIGH"),
        "%3Cscript": ("Cross-Site Scripting (XSS)", "HIGH"),
        "Failed password for root": ("Brute Force", "CRITICAL"),
        "etc/passwd": ("Path Traversal", "HIGH"),
    }

    def fake_model(log_text):
        for marker, (name, severity) in answers.items():
            if marker in log_text:
                return Analysis(detected_vulnerability=name, severity=severity)
        return Analysis(detected_vulnerability="None", severity="NONE")

    results = evaluate(analyze=fake_model, runs=2)
    assert len(results) == 12
    assert all(r.passed for r in results), [r for r in results if not r.passed]
    assert "12/12 checks passed" in to_markdown(results, "fake")


def test_model_errors_count_as_failures():
    def broken(_):
        raise AIServiceError("Ollama is down")

    results = evaluate(analyze=broken)
    assert not any(r.passed for r in results)


def test_recordings_keep_the_first_unedited_answer():
    first_answer = Analysis(detected_vulnerability="Wrong name", severity="LOW", description="as the model said it")
    answers = iter([first_answer, Analysis()] * 6)
    results = evaluate(runs=2, analyze=lambda log: next(answers))
    recordings = to_recordings(results, "llama3")

    assert recordings["model"] == "llama3"
    assert len(recordings["samples"]) == 6
    first = recordings["samples"][0]
    assert first["analysis"] == first_answer.model_dump()
    assert first["log_content"] == (SAMPLES_DIR / first["filename"]).read_text()


def test_recordings_refuse_missing_answers():
    def unavailable(log):
        raise AIServiceError("Ollama is down")

    with pytest.raises(ValueError, match="No answer to record"):
        to_recordings(evaluate(analyze=unavailable), "llama3")
