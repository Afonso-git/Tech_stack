import json

try:
    import ollama
except ModuleNotFoundError:  # pragma: no cover - exercised when dependency is absent
    ollama = None


def analyze_log_with_ai(log_content: str) -> str:
    """Send the supplied log to local Ollama and return a strict JSON security verdict."""
    prompt = f"""
You are a Senior Security Analyst. Analyze the following server log for security vulnerabilities such as SQL Injection, Cross-Site Scripting (XSS), Brute Force, or Path Traversal.

Return ONLY a JSON object with this exact structure and no extra text:
{{
  "detected_vulnerability": "None" or the specific attack name,
  "severity": "LOW" or "MEDIUM" or "HIGH" or "CRITICAL",
  "description": "A concise explanation of what was found or why it is safe",
  "remediation_steps": "A short step-by-step remediation plan"
}}

Log to analyze:
{log_content}
"""

    if ollama is None:
        fallback_error = {
            "detected_vulnerability": "Connection Error",
            "severity": "HIGH",
            "description": "The Ollama Python package is not installed in this environment.",
            "remediation_steps": "Install the ollama package or run the app in an environment with Ollama available.",
        }
        return json.dumps(fallback_error)

    try:
        response = ollama.generate(model="llama3", prompt=prompt, format="json")

        if hasattr(response, "response"):
            result_text = response.response.strip()
        elif isinstance(response, dict):
            result_text = str(response.get("response", "")).strip()
        else:
            result_text = str(response).strip()

        if not result_text:
            raise ValueError("Ollama returned an empty response")

        try:
            parsed = json.loads(result_text)
            if isinstance(parsed, dict):
                return json.dumps(parsed)
        except json.JSONDecodeError:
            pass

        fallback_error = {
            "detected_vulnerability": "Parsing Error",
            "severity": "HIGH",
            "description": "The AI model returned a response that could not be parsed as JSON.",
            "remediation_steps": "Retry the scan or review the local Ollama model output.",
        }
        return json.dumps(fallback_error)
    except Exception as exc:
        fallback_error = {
            "detected_vulnerability": "Connection Error",
            "severity": "HIGH",
            "description": f"Could not communicate with local Ollama. Error: {exc}",
            "remediation_steps": "Make sure the Ollama service is running and the llama3 model is available.",
        }
        return json.dumps(fallback_error)