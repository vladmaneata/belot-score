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

```
uv run belot-score
```

## Test

```
uv run pytest -v
```