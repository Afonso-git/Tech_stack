# AI Log Analyzer

[![CI](https://github.com/Afonso-git/Tech_stack/actions/workflows/ci.yml/badge.svg)](https://github.com/Afonso-git/Tech_stack/actions/workflows/ci.yml)

A full-stack web app that scans server logs for attacks (SQL injection, XSS, brute force, path traversal…) with a **local LLM**. Logs never leave your machine: the analysis runs on [Ollama](https://ollama.com) with `llama3`.

**[Try the online demo](https://afonso-git.github.io/Tech_stack/)** (no account needed). It is the real interface with **recorded** `llama3` answers for six sample logs: a free host has no memory for the model, so no AI runs there. [Run it with Docker](#quick-start-with-docker) to analyse your own logs.

Sign in, upload a log, get a structured report (vulnerability, severity, explanation, remediation steps) and keep every report in a private history.

![Demo: pick a log, run the scan, read the report](docs/demo.gif)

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
| Quality | pytest (55 tests, coverage kept above 95% by CI), Vitest and Testing Library (12 tests), Ruff, oxlint, GitHub Actions |
| Deployment | Docker, Docker Compose; online demo on GitHub Pages |

## Features

- **User accounts**: registration and login with JWT; each user only sees, downloads and deletes their own scans (another user's scan answers 404, so scan ids are not revealed). Passwords are hashed with Argon2id, and login takes the same time whether or not the user exists.
- **Secure uploads**: extension allow-list, MIME check, magic-byte detection of binaries renamed to `.log`, strict UTF-8 check, 10 MB limit enforced while reading the upload in chunks, sanitized display names and UUID storage names.
- **Robust AI integration**: the model's answer is parsed and validated against a schema (severity normalized, lists flattened); if Ollama is down or answers garbage the API returns a clear `503` instead of saving a broken report. Long logs are truncated to fit the model's context window.
- **Non-blocking API**: the blocking Ollama call runs in a worker thread, so the server keeps answering other requests during a scan.
- **Persistent history**: view, download (JSON) and delete past reports.
- **Configurable** with environment variables (database, JWT secret, Ollama host and model, CORS origins).

## Technical decisions

- **Local model instead of a cloud API.** Logs contain IPs, usernames and sometimes secrets. With Ollama they never leave the machine, and there is no cost per request. The price is speed and hardware: `llama3` needs about 8 GB of RAM.
- **The model's answer is untrusted input.** JSON mode only guarantees syntax, so every answer is validated with Pydantic. An unusable answer becomes a `503`, never a broken report in the history.
- **404 instead of 403 for other users' scans.** A 403 would confirm that the id exists.
- **Synchronous scan in a worker thread.** One request, one report: simpler than a job queue and enough for one user at a time. A queue would be the next step for many users.
- **The demo swaps one function.** With `VITE_DEMO=true`, `apiRequest` answers from recorded data instead of the network, so the demo runs the same components as the real app. The normal build does not include the demo code.

**Known limit:** only the first 12,000 characters of a log are sent to the model, so an attack later in a long file is missed. Rule-based pre-filtering (see the roadmap) is meant to solve this.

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
npm test
```

The tests mock the AI model, so they run without Ollama. The frontend tests cover upload, API errors, history, delete confirmation, sign-in, session expiry and the demo mode.

## Model evaluation

[`samples/`](samples) holds six small logs with a known answer: SQL injection, XSS, SSH brute force (ending in a successful login), path traversal, and two clean logs. `samples/expected.json` says what the model should report for each one.

With Ollama running and the model pulled:

```bash
cd backend
python evaluate.py --runs 3 --output ../docs/evaluation.md
```

An attack passes when the model names it and rates it at least the expected severity; a clean log passes when it is rated `NONE` or `LOW`. The script prints a Markdown table with the result and time of every run, and exits with an error if any check fails.

Results with `llama3` (8B) on 23 December 2026, three runs per log ([every run](docs/evaluation.md)):

| Log | Attack named correctly | Passed, severity included |
| --- | --- | --- |
| SQL injection | 3/3 | 3/3 |
| XSS | 3/3 | 3/3 |
| SSH brute force | 3/3 | 0/3 |
| Path traversal | 3/3 | 2/3 |
| Clean logs (two) | no false alarms in 6 runs | 6/6 |
| **Total** | | **14/18** |

The model always recognised the attack but underrates it: all three brute force runs came back as `MEDIUM`, although that log ends with a successful root login. Read the severity as a hint, not a verdict. Six short logs are also a small test, not a benchmark.

## Online demo

`npm run dev:demo` (in `frontend/`) runs the demo locally, and [`demo.yml`](.github/workflows/demo.yml) publishes it to GitHub Pages on every push to `main` that changes the frontend. To record the answers again from the real model:

```bash
cd backend
python evaluate.py --record ../frontend/src/demo/recordings.json
```

The first answer for each sample is saved unedited, even when the model is wrong.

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
  src/App.jsx             state and API calls of the main screen
  src/components/         dashboard, upload, report and history views
  src/demo/               online demo: recorded answers and sample picker
samples/                  example logs with expected answers
docker-compose.yml        Ollama + backend + frontend
```

## Roadmap

- Rate limiting on login and scans
- Pre-filtering of logs with rules (regex) before sending them to the model
- PostgreSQL support and Alembic migrations
