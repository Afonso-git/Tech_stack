# AI Log Analyzer

[![CI](https://github.com/Afonso-git/Tech_stack/actions/workflows/ci.yml/badge.svg)](https://github.com/Afonso-git/Tech_stack/actions/workflows/ci.yml)

A full-stack web app that scans server logs for attacks (SQL injection, XSS, brute force, path traversal…) with a **local LLM**. Logs never leave your machine: the analysis runs on [Ollama](https://ollama.com) with `llama3`.

Sign in, upload a log, get a structured report (vulnerability, severity, explanation, remediation steps) and keep every report in a private history.

![Analysis screen](docs/screenshot-analysis.png)

![Sign-in screen](docs/screenshot-login.png)

![History screen](docs/screenshot-history.png)

## Tech stack

| Layer | Technologies |
| --- | --- |
| Backend | Python 3.10+, FastAPI, SQLAlchemy 2.0, SQLite, Pydantic v2 / pydantic-settings |
| Auth | JWT (PyJWT), OAuth2 password flow, Argon2id password hashing (pwdlib) |
| AI | Ollama (`llama3`), JSON-mode prompting with validation of the model output |
| Frontend | React 19, Vite, Tailwind CSS v4, lucide-react |
| Quality | pytest (52 tests), Ruff, oxlint, GitHub Actions CI |
| Deployment | Docker, Docker Compose |

## Features

- **User accounts**: registration and login with JWT; each user only sees, downloads and deletes their own scans (another user's scan answers 404, so scan ids are not revealed). Passwords are hashed with Argon2id, and login takes the same time whether or not the user exists.
- **Secure uploads**: extension allow-list, MIME check, magic-byte detection of binaries renamed to `.log`, strict UTF-8 check, 10 MB limit enforced while reading the upload in chunks, sanitized display names and UUID storage names.
- **Robust AI integration**: the model's answer is parsed and validated against a schema (severity normalized, lists flattened); if Ollama is down or answers garbage the API returns a clear `503` instead of saving a broken report. Long logs are truncated to fit the model's context window.
- **Non-blocking API**: the blocking Ollama call runs in a worker thread, so the server keeps answering other requests during a scan.
- **Persistent history**: view, download (JSON) and delete past reports.
- **Configurable** with environment variables (database, JWT secret, Ollama host and model, CORS origins).

## Quick start with Docker

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- API docs (Swagger): http://localhost:8000/docs

The first start downloads the `llama3` model (~4.7 GB) into a Docker volume; the `ollama-pull` service waits until Ollama is ready, then pulls it. If a scan says the model is not downloaded, run `docker compose exec ollama ollama pull llama3`. Ollama needs about 8 GB of RAM available to Docker. Create an account on the sign-in screen.

Set `SECRET_KEY` (for example `export SECRET_KEY=$(openssl rand -hex 32)`) to keep sessions across restarts; without it a random key is generated at each start.

## Running locally

Requirements: Python 3.10+, Node 20+, and [Ollama](https://ollama.com/download) with the model pulled (`ollama pull llama3`).

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env                                  # optional
uvicorn main:app --reload

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
```

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Health check and configured model |
| `POST` | `/auth/register` | Create an account (JSON: `username`, `email`, `password`) |
| `POST` | `/auth/login` | OAuth2 password form (`username` = username or email) → JWT |
| `GET` | `/auth/me` | Current user |
| `POST` | `/scan` | Upload a log file (`multipart/form-data`, field `file`) and get the AI report |
| `GET` | `/scans?limit=50` | Your scan history, newest first |
| `GET` | `/scans/{id}` | One report, including the original log |
| `DELETE` | `/scans/{id}` | Delete a report |

Every endpoint except `/` and `/auth/*` needs `Authorization: Bearer <token>`. In Swagger (`/docs`) use the **Authorize** button.

Example:

```bash
curl -X POST http://localhost:8000/auth/register -H "Content-Type: application/json" \
     -d '{"username": "demo", "email": "demo@example.com", "password": "demo-password-1"}'
TOKEN=$(curl -s -X POST http://localhost:8000/auth/login -d "username=demo&password=demo-password-1" | jq -r .access_token)
curl -H "Authorization: Bearer $TOKEN" -F "file=@/var/log/auth.log" http://localhost:8000/scan
```

```json
{
  "scan_id": 1,
  "filename": "auth.log",
  "analysis": {
    "detected_vulnerability": "Brute Force",
    "severity": "HIGH",
    "description": "48 failed SSH logins for root from 198.51.100.23 in 2 minutes.",
    "remediation_steps": "1. Disable root SSH login.\n2. Enable fail2ban.\n3. Use key-based authentication."
  }
}
```

## Tests and linting

```bash
cd backend
pytest -v
ruff check . && ruff format --check .

cd ../frontend
npm run lint
```

The tests mock the AI model, so they run without Ollama.

## Model evaluation

[`samples/`](samples) holds six small logs with a known answer: SQL injection, XSS, SSH brute force (ending in a successful login), path traversal, and two clean logs. `samples/expected.json` says what the model should report for each one.

With Ollama running and the model pulled:

```bash
cd backend
python evaluate.py --runs 3 --output ../docs/evaluation.md
```

An attack passes when the model names it and rates it at least the expected severity; a clean log passes when it is rated `NONE` or `LOW`. The script prints a Markdown table with the result and time of every run, and exits with an error if any check fails.

## Project structure

```
backend/
  main.py                 app setup (CORS, routers)
  app/routers/            auth and scan endpoints
  app/auth.py             password hashing, JWT, current-user dependency
  app/config.py           settings from environment variables
  app/database.py         engine, sessions, table creation
  app/models/             SQLAlchemy models (User, ScanHistory)
  app/schemas.py          Pydantic response models
  app/security.py         upload validation
  app/services/ai_service.py  prompt, Ollama call and output validation
  evaluate.py             scores the model against samples/
  tests/                  pytest suite
frontend/
  src/api.js              API client (token handling, session expiry)
  src/AuthGate.jsx        shows the sign-in screen or the app
  src/AuthScreen.jsx      sign-in and registration
  src/App.jsx             dashboard, upload, report and history views
samples/                  example logs with expected answers
docker-compose.yml        Ollama + backend + frontend
```

## Roadmap

- Rate limiting on login and scans
- Pre-filtering of logs with rules (regex) before sending them to the model
- PostgreSQL support and Alembic migrations
