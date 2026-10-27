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


def test_play_hand_updates_scores():
    # 1. create a game and keep its id
    create_response = client.post("/games", json={"players": ["A", "B", "C"]})
    game_id = create_response.json()["game_id"]

    # 2. send the hand
    response = client.post(
        f"/games/{game_id}/hands",
        json={
            "value": 16,
            "declarer": "C",
            "no_tricks": [],
            "others": {"A": 7, "B": 5},
        },
    )

    # 3. check the status code
    assert response.status_code == 200

    # 4. check the scores
    players = response.json()["players"]
    scores = {player["name"]: player["score"] for player in players}
    bolts = {player["name"]: player["bolts"] for player in players}
    assert scores == {"A": 11, "B": 5, "C": 0}
    assert bolts == {"A": 0, "B": 0, "C": 1}


def test_play_hand_for_nonexistent_game_returns_404():
    create_response = client.post("/games", json={"players": ["A", "B", "C"]})
    game_id = create_response.json()["game_id"] + 1

    response = client.post(
        f"/games/{game_id}/hands",
        json={
            "value": 16,
            "declarer": "C",
            "no_tricks": [],
            "others": {"A": 0, "B": 0},
        },
    )

    assert response.status_code == 404


def test_play_hand_with_invalid_value_returns_422():
    create_response = client.post("/games", json={"players": ["A", "B", "C"]})
    game_id = create_response.json()["game_id"]

    response = client.post(
        f"/games/{game_id}/hands",
        json={
            "value": 0,
            "declarer": "C",
            "no_tricks": [],
            "others": {"A": 0, "B": 0},
        },
    )

    assert response.status_code == 422


def test_play_hand_after_winner_returns_409():
    create_response = client.post("/games", json={"players": ["A", "B", "C"]})
    game_id = create_response.json()["game_id"]
    hand = {
        "value": 16,
        "declarer": "A",
        "no_tricks": [],
        "others": {"B": 0, "C": 0},
    }

    # A gets 16 per hand: 96 after 6 hands, 112 after 7
    for _ in range(7):
        response = client.post(f"/games/{game_id}/hands", json=hand)
        assert response.status_code == 200

    game = client.get(f"/games/{game_id}").json()
    assert game["winner"] is not None

    response = client.post(f"/games/{game_id}/hands", json=hand)
    assert response.status_code == 409


def test_get_nonexistent_game_returns_404():
    create_response = client.post("/games", json={"players": ["A", "B", "C"]})
    game_id = create_response.json()["game_id"] + 1

    response = client.get(f"/games/{game_id}")

    assert response.status_code == 404


def test_create_game_with_empty_player_name_returns_422():
    response = client.post("/games", json={"players": ["A", " ", "C"]})
    assert response.status_code == 422


def test_create_game_with_duplicate_player_names_returns_422():
    response = client.post("/games", json={"players": ["A", "B", "A"]})
    assert response.status_code == 422


def test_create_game_with_invalid_number_of_players_returns_422():
    response = client.post("/games", json={"players": ["A"]})
    assert response.status_code == 422
    response = client.post("/games", json={"players": ["A", "B", "C", "D", "E"]})
    assert response.status_code == 422


def test_create_game_with_names_differing_only_by_spaces_returns_422():
    response = client.post("/games", json={"players": ["Ion", "Ion ", "Ana"]})
    assert response.status_code == 422
