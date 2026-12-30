"""Security analysis of server logs with a local LLM served by Ollama."""

import json
import logging
from typing import Any

from app.config import settings
from app.schemas import Analysis

try:
    import ollama
except ModuleNotFoundError:  # pragma: no cover - exercised when the dependency is absent
    ollama = None

logger = logging.getLogger(__name__)

# llama3 has an 8k token context window: only send the part of the log that fits.
MAX_LOG_CHARS = 12_000
# Ollama uses 4k by default and silently drops what does not fit, so ask for the full window.
CONTEXT_TOKENS = 8192

VALID_SEVERITIES = {"NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"}

PROMPT_TEMPLATE = """
You are a Senior Security Analyst. Analyze the following server log for security vulnerabilities
such as SQL Injection, Cross-Site Scripting (XSS), Brute Force, or Path Traversal.

Return ONLY a JSON object with this exact structure and no extra text:
{{
  "detected_vulnerability": "None" or the specific attack name,
  "severity": "NONE" or "LOW" or "MEDIUM" or "HIGH" or "CRITICAL",
  "description": "A concise explanation of what was found or why it is safe",
  "remediation_steps": "A short step-by-step remediation plan"
}}

Log to analyze{truncation_note}:
{log_content}
"""


class AIServiceError(Exception):
    """Raised when the AI model cannot be reached or returns an unusable answer."""


def build_prompt(log_content: str) -> str:
    truncation_note = ""
    if len(log_content) > MAX_LOG_CHARS:
        log_content = log_content[:MAX_LOG_CHARS]
        truncation_note = f" (truncated to the first {MAX_LOG_CHARS} characters)"
    return PROMPT_TEMPLATE.format(log_content=log_content, truncation_note=truncation_note)


def _as_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, list):
        return "\n".join(str(item) for item in value)
    return str(value).strip()


def parse_model_output(raw: str) -> Analysis:
    """Turn the model's raw answer into a validated Analysis, tolerating small deviations."""
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise AIServiceError("The AI model returned a response that is not valid JSON.") from exc

    if not isinstance(data, dict):
        raise AIServiceError("The AI model returned JSON that is not an object.")

    severity = _as_text(data.get("severity")).upper()
    if severity not in VALID_SEVERITIES:
        severity = "UNKNOWN"

    return Analysis(
        detected_vulnerability=_as_text(data.get("detected_vulnerability")) or "None",
        severity=severity,
        description=_as_text(data.get("description")),
        remediation_steps=_as_text(data.get("remediation_steps")),
    )


def analyze_log_with_ai(log_content: str, client: Any | None = None) -> Analysis:
    """Send the log to the local Ollama model and return its security verdict."""
    if client is None:
        if ollama is None:
            raise AIServiceError("The 'ollama' Python package is not installed.")
        client = ollama.Client(host=settings.ollama_host, timeout=settings.ollama_timeout_seconds)

    try:
        response = client.generate(
            model=settings.ollama_model,
            prompt=build_prompt(log_content),
            format="json",
            options={"num_ctx": CONTEXT_TOKENS},
        )
    except Exception as exc:
        if getattr(exc, "status_code", None) == 404:
            # Ollama is up but the model has not been downloaded yet.
            logger.warning("Model %r not found in Ollama at %s", settings.ollama_model, settings.ollama_host)
            raise AIServiceError(
                f"The AI model '{settings.ollama_model}' is not downloaded yet. "
                f"Run: ollama pull {settings.ollama_model} "
                f"(with Docker: docker compose exec ollama ollama pull {settings.ollama_model})."
            ) from exc
        logger.exception("Could not reach Ollama at %s", settings.ollama_host)
        raise AIServiceError(
            f"Could not reach the AI model at {settings.ollama_host}. "
            f"Make sure Ollama is running and the '{settings.ollama_model}' model is pulled."
        ) from exc

    if isinstance(response, dict):
        raw = str(response.get("response", ""))
    else:
        raw = str(getattr(response, "response", "") or "")

    if not raw.strip():
        raise AIServiceError("The AI model returned an empty response.")

    return parse_model_output(raw)
