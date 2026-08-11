# TECH_STACK(In progress)

A modern FastAPI and React application for uploading documents, analyzing them with an AI workflow, and reviewing the results from a polished dashboard.

## Project structure

- [backend](backend): FastAPI backend service
  - [backend/main.py](backend/main.py): API entrypoint and file upload endpoint
  - [backend/app](backend/app): database, models, services, and security helpers
  - [backend/requirements.txt](backend/requirements.txt): Python dependencies
- [frontend](frontend): Vite + React frontend
  - [frontend/src](frontend/src): dashboard UI, upload experience, and report history
  - [frontend/package.json](frontend/package.json): frontend dependencies and scripts
  - [frontend/tailwind.config.js](frontend/tailwind.config.js): Tailwind configuration
  - [frontend/postcss.config.js](frontend/postcss.config.js): Tailwind PostCSS setup

## Features

- Secure document upload with validation for file type, file size, and filename safety
- AI-driven report generation and summary display
- Clean, modern dashboard with a light grey interface and blue accent styling
- Persistent scan history for reviewed files

## Backend setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at http://localhost:5173 and the backend at http://localhost:8000.

## API endpoints

- GET /: health check
- POST /scan: upload a file and receive an AI-backed analysis response
- GET /scans: return saved scan history

## Testing

```bash
cd backend
python -m unittest discover -s tests -v
```
