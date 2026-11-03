import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from belot_score.db import Base, GamePlayerRow, HandPointRow, HandRow
from belot_score.game import Hand
from belot_score.repository import GameNotFoundError, add_hand, create_game, load_game


@pytest.fixture
def session():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


def test_create_game_saves_players_in_order(session):
    game_id = create_game(session, ["Ion", "Ana", "Vlad"])
    rows = session.scalars(
        select(GamePlayerRow)
        .where(GamePlayerRow.game_id == game_id)
        .order_by(GamePlayerRow.position)
    ).all()
    assert [row.name for row in rows] == ["Ion", "Ana", "Vlad"]


def test_add_hand_saves_hand_points(session):
    game_id = create_game(session, ["Ion", "Ana", "Vlad"])
    from belot_score.game import Hand

    hand = Hand(
        declarer="Ion", value=16, no_tricks={"Ana"}, others={"Ana": 0, "Vlad": 5}
    )
    add_hand(session, game_id, hand)
    rows = session.scalars(select(HandRow).where(HandRow.game_id == game_id)).all()
    assert len(rows) == 1
    hand_row = rows[0]
    assert hand_row.declarer == "Ion"
    assert hand_row.value == 16
    assert hand_row.position == 0


def test_add_hand__put_declarer_in_no_tricks_0_points(session):
    game_id = create_game(session, ["Ion", "Ana", "Vlad"])
    hand = Hand(
        declarer="Ion", value=16, no_tricks={"Ion"}, others={"Ana": 11, "Vlad": 5}
    )
    add_hand(session, game_id, hand)
    hand_row = session.scalars(select(HandRow).where(HandRow.game_id == game_id)).one()
    rows = session.scalars(
        select(HandPointRow).where(HandPointRow.hand_id == hand_row.id)
    ).all()
    saved = {row.player: (row.points, row.no_tricks) for row in rows}
    assert saved == {"Ion": (0, True), "Ana": (11, False), "Vlad": (5, False)}


def test_load_game_returns_correct_game(session):
    game_id = create_game(session, ["Ion", "Ana", "Vlad"])
    hand = Hand(declarer="Vlad", value=16, no_tricks=set(), others={"Ana": 5, "Ion": 7})
    add_hand(session, game_id, hand)
    game = load_game(session, game_id)
    assert [player.name for player in game.players] == ["Ion", "Ana", "Vlad"]
    assert len(game.history) == 1
    assert game.players[0].score == 11
    assert game.players[1].score == 5
    assert game.players[2].score == 0
    assert game.players[2].bolts == 1


def test_load_game_raises_game_not_found_error(session):
    with pytest.raises(GameNotFoundError):
        load_game(session, 999)
