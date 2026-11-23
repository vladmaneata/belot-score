import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from belot_score.api import app
from belot_score.db import Base, get_session

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)


def override_get_session():
    from sqlalchemy.orm import Session

    with Session(test_engine) as session:
        yield session


app.dependency_overrides[get_session] = override_get_session

client = TestClient(app)


@pytest.fixture(autouse=True)
def use_test_database():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(test_engine)

    def override_get_session():
        with Session(test_engine) as session:
            yield session

    app.dependency_overrides[get_session] = override_get_session
    yield
    app.dependency_overrides.clear()


def create_test_game(players=("A", "B", "C")):
    response = client.post("/parties", json={"players": list(players)})
    return response.json()["party_id"]


def test_create_game_returns_id():
    game_id = create_test_game()
    assert game_id == 1


def test_create_game_returns_party_and_game_id():
    response = client.post("/parties", json={"players": ["A", "B", "C"]})
    data = response.json()
    assert "party_id" in data
    assert "game_id" in data


def play_normal_hands(game_id, count):
    hand = {
        "value": 16,
        "declarer": "A",
        "no_tricks": [],
        "others": {"B": 0},
    }
    for _ in range(count):
        response = client.post(f"/games/{game_id}/hands", json=hand)
        assert response.status_code == 200


def blind_hand_body():
    return {
        "value": 16,
        "declarer": "A",
        "no_tricks": [],
        "others": {"B": 0},
    }


def test_undo_returns_and_persists_the_restored_game():
    game_id = create_test_game()
    initial = client.get(f"/games/{game_id}").json()
    played = client.post(
        f"/games/{game_id}/hands",
        json={
            "value": 16,
            "declarer": "C",
            "no_tricks": [],
            "others": {"A": 7, "B": 5},
        },
    )
    assert played.status_code == 200
    assert len(played.json()["history"]) == 1

    response = client.post(f"/games/{game_id}/undo")

    assert response.status_code == 200
    restored = client.get(f"/games/{game_id}")
    assert restored.status_code == 200
    assert restored.json() == initial
    assert response.json() == initial


def test_undo_without_history_returns_422():
    game_id = create_test_game()

    response = client.post(f"/games/{game_id}/undo")

    assert response.status_code == 422
    assert response.json() == {"detail": "Nu există nicio mână de anulat"}


def test_undo_nonexistent_game_returns_404():
    response = client.post("/games/99999/undo")
    assert response.status_code == 404
    assert response.json() == {"detail": "Partida nu a fost găsită"}


def test_play_hand_updates_scores():
    # 1. create a game and keep its id
    game_id = create_test_game()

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
    game_id = create_test_game() + 1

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
    game_id = create_test_game()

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
    game_id = create_test_game()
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
    game_id = create_test_game() + 1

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


def test_penalize_nonexistent_game_returns_404():
    response = client.post("/games/999/penalize", json={"penalized_player": "A"})
    assert response.status_code == 404


def test_penalize_without_penalized_player_returns_422():
    game_id = create_test_game()
    response = client.post(f"/games/{game_id}/penalize", json={"penalized_player": ""})
    assert response.status_code == 422


def test_penalize_after_winner_returns_409():
    game_id = create_test_game()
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

    response = client.post(f"/games/{game_id}/penalize", json={"penalized_player": "A"})
    assert response.status_code == 409


def test_skip_hand_returns_updated_game():
    game_id = create_test_game()

    response = client.post(f"/games/{game_id}/skip")

    assert response.status_code == 200
    data = response.json()
    assert "players" in data
    assert len(data["players"]) == 3


def test_skip_hand_for_nonexistent_game_returns_404():
    response = client.post("/games/99999/skip")

    assert response.status_code == 404
    assert response.json()["detail"] == "Partida nu a fost găsită"


def test_skip_hand_after_winner_returns_409():
    game_id = create_test_game()
    hand = {
        "value": 16,
        "declarer": "A",
        "no_tricks": [],
        "others": {"B": 0, "C": 0},
    }

    for _ in range(7):
        response = client.post(f"/games/{game_id}/hands", json=hand)
        assert response.status_code == 200

    response = client.post(f"/games/{game_id}/skip")

    assert response.status_code == 409
    assert response.json()["detail"] == "Partida s-a încheiat deja"


def test_get_parties_returns_all_parties():
    client.post("/parties", json={"players": ["A", "B", "C"]})
    client.post("/parties", json={"players": ["D", "E", "F"]})
    response = client.get("/parties/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert "party_id" in data[0]
    assert "party_id" in data[1]


def test_get_party_route_returns_party_games():
    create_response = client.post("/parties", json={"players": ["A", "B", "C"]})
    party_id = create_response.json()["party_id"]
    game_id = create_response.json()["game_id"]

    response = client.get(f"/parties/{party_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["party_id"] == party_id
    assert data["players"] == ["A", "B", "C"]
    assert data["games"] == [{"game_id": game_id, "winner": None}]


def test_start_game_for_party_returns_game_id():
    response = client.post("/parties", json={"players": ["A", "B", "C"]})
    party_id = response.json()["party_id"]
    response = client.post(f"/parties/{party_id}/games")
    assert response.status_code == 201
    data = response.json()
    assert "game_id" in data
    assert isinstance(data["game_id"], int)
    game_id = data["game_id"]
    response = client.get(f"/games/{game_id}")
    assert response.status_code == 200
    game_data = response.json()
    assert "players" in game_data
    assert len(game_data["players"]) == 3
    assert [player["name"] for player in game_data["players"]] == ["A", "B", "C"]


def test_start_game_for_nonexistent_party_returns_404():
    response = client.post("/parties/99999/games")
    assert response.status_code == 404
    assert response.json()["detail"] == "Masa nu a fost găsită"


def test_get_nonexistent_party_returns_404():
    response = client.get("/parties/99999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Masa nu a fost găsită"


def test_start_game_for_party_adds_second_game():
    create_response = client.post("/parties", json={"players": ["A", "B", "C"]})
    party_id = create_response.json()["party_id"]
    first_game_id = create_response.json()["game_id"]

    response = client.post(f"/parties/{party_id}/games")
    assert response.status_code == 201
    second_game_id = response.json()["game_id"]

    data = client.get(f"/parties/{party_id}").json()
    assert data["games"] == [
        {"game_id": first_game_id, "winner": None},
        {"game_id": second_game_id, "winner": None},
    ]


def test_delete_game_route_deletes_game():
    create_response = client.post("/parties", json={"players": ["A", "B", "C"]})
    game_id = create_response.json()["game_id"]

    response = client.delete(f"/games/{game_id}")
    assert response.status_code == 204

    get_response = client.get(f"/games/{game_id}")
    assert get_response.status_code == 404


def test_delete_party_route_deletes_party():
    create_response = client.post("/parties", json={"players": ["A", "B", "C"]})
    party_id = create_response.json()["party_id"]

    response = client.delete(f"/parties/{party_id}")
    assert response.status_code == 204

    get_response = client.get(f"/parties/{party_id}")
    assert get_response.status_code == 404


def test_blind_hand_for_nonexistent_game_returns_404():
    response = client.post("/games/99999/blind-hands", json=blind_hand_body())
    assert response.status_code == 404


def test_blind_hand_with_three_players_returns_422():
    game_id = create_test_game()
    response = client.post(
        f"/games/{game_id}/blind-hands",
        json={
            "value": 16,
            "declarer": "A",
            "no_tricks": [],
            "others": {"B": 0, "C": 0},
        },
    )
    assert response.status_code == 422


def test_blind_hand_before_reaching_50_returns_422():
    game_id = create_test_game(("A", "B"))
    play_normal_hands(game_id, 1)  # A: 16

    response = client.post(f"/games/{game_id}/blind-hands", json=blind_hand_body())

    assert response.status_code == 422


def test_blind_hand_with_small_difference_returns_422():
    game_id = create_test_game(("A", "B"))
    for _ in range(4):
        response = client.post(
            f"/games/{game_id}/hands",
            json={
                "value": 22,
                "declarer": "A",
                "no_tricks": [],
                "others": {"B": 9},
            },
        )
        assert response.status_code == 200

    response = client.post(f"/games/{game_id}/blind-hands", json=blind_hand_body())

    assert response.status_code == 422


def test_blind_hand_after_winner_returns_409():
    game_id = create_test_game(("A", "B"))
    play_normal_hands(game_id, 7)  # A: 112, partida terminată
    assert client.get(f"/games/{game_id}").json()["winner"] is not None

    response = client.post(f"/games/{game_id}/blind-hands", json=blind_hand_body())

    assert response.status_code == 409


def test_blind_hand_is_recorded_when_allowed():
    game_id = create_test_game(("A", "B"))
    play_normal_hands(game_id, 4)  # A: 64, B: 0 -> blind permis

    response = client.post(f"/games/{game_id}/blind-hands", json=blind_hand_body())

    assert response.status_code == 200
    assert len(response.json()["history"]) == 5


def test_blind_hand_survives_reload():
    game_id = create_test_game(("A", "B"))
    play_normal_hands(game_id, 4)

    response = client.post(f"/games/{game_id}/blind-hands", json=blind_hand_body())
    assert response.status_code == 200

    reloaded = client.get(f"/games/{game_id}")
    assert reloaded.status_code == 200
    assert reloaded.json() == response.json()
