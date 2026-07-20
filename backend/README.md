# AI Log Analyzer

A FastAPI project for uploading server log files, storing them in a local database, and preparing the foundation for future AI-based vulnerability analysis.

## Project structure

- [main.py](main.py): application entrypoint and API routes
- [app/config.py](app/config.py): environment-based configuration
- [app/database.py](app/database.py): database engine and session management
- [app/models](app/models): SQLAlchemy models for users and scan history
- [app/routers](app/routers): route modules for future API expansion
- [app/schemas](app/schemas): Pydantic schemas for request/response validation
- [tests](tests): regression tests for the upload flow

## Features

- Upload a log file through the /scan endpoint
- Read and store the log content in the database
- Keep a history of scans via the /scans endpoint
- Use a simple local SQLite database for development

## Requirements

Install the dependencies in your virtual environment:

```bash
pip install -r requirements.txt
```

## Run the application

```bash
uvicorn main:app --reload
```

## API endpoints

- GET /: health check
- POST /scan: upload a log file and save it to the database
- GET /scans: list saved scans in reverse chronological order

## Testing

Run the test suite:

```bash
python -m unittest discover -s tests -v
```
