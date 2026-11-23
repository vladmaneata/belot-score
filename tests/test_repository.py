import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from belot_score.db import (
    Base,
    GamePlayerRow,
    GameRow,
    HandPointRow,
    HandRow,
    PartyPlayerRow,
    PartyRow,
)
from belot_score.game import Hand
from belot_score.repository import (
    GameNotFoundError,
    add_hand,
    add_blind_hand,
    create_game,
    create_party,
    delete_game,
    delete_party,
    get_parties,
    load_game,
    penalize,
    skip_hand,
    undo_last_hand,
)


@pytest.fixture
def session():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


def make_game(session, players):
    party_id = create_party(session, players)
    return create_game(session, party_id)


def test_create_party_saves_players_in_order(session):
    party_id = create_party(session, ["Ion", "Ana", "Vlad"])
    rows = session.scalars(
        select(PartyPlayerRow)
        .where(PartyPlayerRow.party_id == party_id)
        .order_by(PartyPlayerRow.position)
    ).all()
    assert [row.name for row in rows] == ["Ion", "Ana", "Vlad"]


def test_create_party_returns_party_id(session):
    party_id = create_party(session, ["Ion", "Ana", "Vlad"])
    assert party_id is not None


def test_get_parties_returns_all_parties(session):
    create_party(session, ["Ion", "Ana", "Vlad"])
    create_party(session, ["Alice", "Bob", "Charlie"])
    parties = get_parties(session)
    assert len(parties) == 2
    assert parties[0].party_id is not None
    assert parties[1].party_id is not None
    assert parties[0].players == ["Alice", "Bob", "Charlie"]
    assert parties[1].players == ["Ion", "Ana", "Vlad"]
    assert parties[0].number_of_games == 0
    assert parties[1].number_of_games == 0


def test_add_hand_saves_hand_points(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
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
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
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

def test_add_blind_hand_saves_score_correctly(session):
    game_id = make_game(session, ["Noi", "Voi"])
    from belot_score.game import Hand

    hand = Hand(
        declarer="Noi", value=56, no_tricks=set(), others={"Voi": 0}
    )
    add_hand(session, game_id, hand)
    hand = Hand(
        declarer="Voi", value=18, no_tricks=set(), others={"Noi": 0}
    )
    add_blind_hand(session, game_id, hand)
    rows = session.scalars(
    select(HandRow).where(
        HandRow.game_id == game_id,
        HandRow.declarer == "Voi",
    )
    ).all()
    assert len(rows) == 1
    blind_hand_row = rows[0]
    assert blind_hand_row.declarer == "Voi"
    assert blind_hand_row.value == 18


def test_load_game_returns_correct_game(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    hand = Hand(declarer="Vlad", value=16, no_tricks=set(), others={"Ana": 5, "Ion": 7})
    add_hand(session, game_id, hand)
    game = load_game(session, game_id)
    assert [player.name for player in game.players] == ["Ion", "Ana", "Vlad"]
    assert len(game.history) == 1
    assert game.players[0].score == 11
    assert game.players[1].score == 5
    assert game.players[2].score == 0
    assert game.players[2].bolts == 1

def test_load_games_plays_blind_hand(session):
    game_id = make_game(session, ["Noi", "Voi"])
    hand = Hand(
        declarer="Noi", value=58, no_tricks=set(), others={"Voi": 4}
    )
    add_hand(session, game_id, hand)
    hand = Hand(
        declarer="Voi", value=18, no_tricks=set(), others={"Noi": 4}
    )
    add_blind_hand(session, game_id, hand)
    game = load_game(session, game_id)
    assert len(game.history) == 2
    assert game.players[0].score == 58
    assert game.players[1].score == 30

def test_load_games_put_two_bolts(session):
    game_id = make_game(session, ["Noi", "Voi"])
    hand = Hand(
        declarer="Noi", value=58, no_tricks=set(), others={"Voi": 4}
    )
    add_hand(session, game_id, hand)
    hand = Hand(
        declarer="Voi", value=16, no_tricks=set(), others={"Noi": 9}
    )
    add_blind_hand(session, game_id, hand)
    game = load_game(session, game_id)
    assert len(game.history) == 2
    assert game.players[0].score == 70
    assert game.players[1].score == 4
    assert game.players[1].bolts == 2



def test_load_game_raises_game_not_found_error(session):
    with pytest.raises(GameNotFoundError):
        load_game(session, 999)


def test_load_game_with_no_hands(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    game = load_game(session, game_id)
    assert [player.name for player in game.players] == ["Ion", "Ana", "Vlad"]
    assert len(game.history) == 0
    assert all(player.score == 0 for player in game.players)
    assert all(player.bolts == 0 for player in game.players)


def test_load_game_with_skipped_hand(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    hand = Hand(
        declarer="Ion", value=16, no_tricks={"Ana"}, others={"Ana": 0, "Vlad": 5}
    )
    add_hand(session, game_id, hand)
    skip_hand(session, game_id)
    session.commit()
    game = load_game(session, game_id)
    assert len(game.history) == 2
    assert game.history[1].kind == "skip"


def test_load_game_with_penalty(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    hand = Hand(declarer="Ion", value=16, no_tricks=set(), others={"Ana": 4, "Vlad": 5})
    add_hand(session, game_id, hand)
    penalize(session, game_id, "Vlad")
    session.commit()
    game = load_game(session, game_id)
    assert len(game.history) == 2
    assert game.history[1].kind == "penalty"
    assert game.players[2].score == -5


@pytest.mark.parametrize("kind", ["hand", "skip", "penalty"])
def test_undo_last_hand_restores_previous_game_and_preserves_other_games(session, kind):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    hand = Hand(declarer="Vlad", value=16, no_tricks=set(), others={"Ana": 5, "Ion": 7})
    add_hand(session, game_id, hand)
    session.commit()
    before = load_game(session, game_id)
    if kind == "hand":
        add_hand(session, game_id, hand)
    elif kind == "skip":
        skip_hand(session, game_id)
    else:
        penalize(session, game_id, "Ana")
    other_id = make_game(session, ["A", "B", "C"])
    skip_hand(session, other_id)
    session.commit()

    undo_last_hand(session, game_id)
    session.commit()

    assert load_game(session, game_id) == before
    assert len(load_game(session, other_id).history) == 1
    assert (
        session.scalars(select(HandRow).where(HandRow.game_id == game_id))
        .one()
        .position
        == 0
    )


def test_undo_last_hand_deletes_only_its_hand_points(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    hand = Hand(declarer="Vlad", value=16, no_tricks=set(), others={"Ana": 5, "Ion": 7})
    add_hand(session, game_id, hand)
    add_hand(session, game_id, hand)
    other_id = make_game(session, ["Ion", "Ana", "Vlad"])
    add_hand(session, other_id, hand)
    session.commit()

    last_hand = session.scalars(
        select(HandRow)
        .where(HandRow.game_id == game_id)
        .order_by(HandRow.position.desc())
    ).first()
    assert last_hand is not None
    last_hand_id = last_hand.id
    before = set(
        session.execute(
            select(
                HandPointRow.hand_id,
                HandPointRow.player,
                HandPointRow.points,
                HandPointRow.no_tricks,
            )
        ).all()
    )
    assert len(before) == 6
    assert sum(row.hand_id == last_hand_id for row in before) == 2

    undo_last_hand(session, game_id)
    session.commit()

    after = set(
        session.execute(
            select(
                HandPointRow.hand_id,
                HandPointRow.player,
                HandPointRow.points,
                HandPointRow.no_tricks,
            )
        ).all()
    )
    assert after == {row for row in before if row.hand_id != last_hand_id}
    assert session.get(HandRow, last_hand_id) is None


def test_undo_only_hand_restores_initial_scores_and_bolts(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    add_hand(
        session,
        game_id,
        Hand(declarer="Vlad", value=16, no_tricks=set(), others={"Ana": 5, "Ion": 7}),
    )
    session.commit()

    undo_last_hand(session, game_id)
    session.commit()

    game = load_game(session, game_id)
    assert game.history == []
    assert game.winner is None
    assert all(player.score == 0 and player.bolts == 0 for player in game.players)
    assert session.scalars(select(HandPointRow)).all() == []


def test_undo_without_history_raises(session):
    game_id = make_game(session, ["Ion", "Ana", "Vlad"])
    session.commit()

    with pytest.raises(ValueError, match="Nu există nicio mână de anulat"):
        undo_last_hand(session, game_id)


def test_delete_party_deletes_all_related_rows(session):
    party_id = create_party(session, ["Ion", "Ana", "Vlad"])
    game_id = create_game(session, party_id)
    hand = Hand(declarer="Vlad", value=16, no_tricks=set(), others={"Ana": 5, "Ion": 7})
    add_hand(session, game_id, hand)
    session.flush()  # Ensure hand.id is populated
    session.commit()

    delete_party(session, party_id)
    session.commit()

    for row_type in [
        PartyRow,
        PartyPlayerRow,
        GameRow,
        GamePlayerRow,
        HandRow,
        HandPointRow,
    ]:
        count = session.scalar(select(func.count()).select_from(row_type))
        assert count == 0, row_type.__tablename__


def test_delete_game_keeps_the_other_game(session):
    party_id = create_party(session, ["Ion", "Ana", "Vlad"])
    deleted_id = create_game(session, party_id)
    kept_id = create_game(session, party_id)
    hand = Hand(declarer="Vlad", value=16, no_tricks=set(), others={"Ana": 5, "Ion": 7})
    add_hand(session, deleted_id, hand)
    add_hand(session, kept_id, hand)

    delete_game(session, deleted_id)

    def count(row_type, *conditions):
        return session.scalar(
            select(func.count()).select_from(row_type).where(*conditions)
        )

    # The deleted game and everything that belonged to it are gone
    assert session.get(GameRow, deleted_id) is None
    assert count(GamePlayerRow, GamePlayerRow.game_id == deleted_id) == 0
    assert count(HandRow, HandRow.game_id == deleted_id) == 0

    # The other game is untouched
    assert count(GamePlayerRow, GamePlayerRow.game_id == kept_id) == 3
    assert count(HandRow, HandRow.game_id == kept_id) == 1

    # Only the kept hand's points are left (Ana and Ion), so no orphans
    assert count(HandPointRow) == 2

    # The party is still there
    assert session.get(PartyRow, party_id) is not None
