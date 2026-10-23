import pytest
from fastapi.testclient import TestClient

from belot_score.api import app, games

client = TestClient(app)


@pytest.fixture(autouse=True)
def clear_games():
    games.clear()


def test_create_game_returns_id():
    response = client.post("/games", json={"players": ["A", "B", "C"]})
    assert response.status_code == 201
    assert response.json() == {"game_id": 1}


def test_created_game_returns_game():
    create_response = client.post("/games", json={"players": ["A", "B", "C"]})
    game_id = create_response.json()["game_id"]
    response = client.get(f"/games/{game_id}")
    assert response.status_code == 200
    data = response.json()
    assert "players" in data
    assert len(data["players"]) == 3
    assert all("name" in player for player in data["players"])
