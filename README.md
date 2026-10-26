# belot-score

Score keeper for the Belot card game, built as a learning project.

## Requirements

- Python 3.13+
- [uv](https://docs.astral.sh/uv/)

## Setup

```
uv sync
uv run pre-commit install
```

On networks with custom TLS certificates, add `--system-certs` to uv commands.

## Run
Optional: copy `.env.example` to `.env` to change settings.

Start the API server:

```
uv run fastapi dev src/belot_score/api.py
```

Then open http://127.0.0.1:8000/docs to try the API in the browser.

## Frontend

```
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

The API server must be running (see Run). Open http://localhost:5173.

## Test

```
uv run pytest -v
```