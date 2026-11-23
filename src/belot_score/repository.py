from dataclasses import dataclass

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from belot_score.db import (
    GamePlayerRow,
    GameRow,
    HandPointRow,
    HandRow,
    PartyPlayerRow,
    PartyRow,
)
from belot_score.game import Game, Hand, Player


@dataclass
class PartySummary:
    party_id: int
    players: list[str]
    number_of_games: int


@dataclass
class PartyDetail:
    party_id: int
    players: list[str]
    game_ids: list[int]


class GameNotFoundError(Exception):
    pass


class PartyNotFoundError(Exception):
    pass


def _next_position(session: Session, game_id: int) -> int:
    position = session.scalar(
        select(func.count()).select_from(HandRow).where(HandRow.game_id == game_id)
    )
    if position is None:
        position = 0
    return position


def create_party(session: Session, players: list[str]) -> int:
    party_row = PartyRow()
    session.add(party_row)
    session.flush()
    for position, player in enumerate(players):
        party_player_row = PartyPlayerRow(
            party_id=party_row.id, position=position, name=player
        )
        session.add(party_player_row)
    return party_row.id


def get_parties(session: Session) -> list[PartySummary]:
    party_rows = session.scalars(select(PartyRow).order_by(PartyRow.id.desc())).all()
    summaries = []
    for party_row in party_rows:
        players = session.scalars(
            select(PartyPlayerRow.name)
            .where(PartyPlayerRow.party_id == party_row.id)
            .order_by(PartyPlayerRow.position)
        ).all()
        number_of_games = session.scalar(
            select(func.count())
            .select_from(GameRow)
            .where(GameRow.party_id == party_row.id)
        )
        summaries.append(
            PartySummary(
                party_id=party_row.id,
                players=list(players),
                number_of_games=number_of_games or 0,
            )
        )
    return summaries


def get_party(session: Session, party_id: int) -> PartyDetail:
    party_row = session.get(PartyRow, party_id)
    if not party_row:
        raise PartyNotFoundError()
    players = session.scalars(
        select(PartyPlayerRow.name)
        .where(PartyPlayerRow.party_id == party_id)
        .order_by(PartyPlayerRow.position)
    ).all()
    game_ids = session.scalars(
        select(GameRow.id).where(GameRow.party_id == party_id).order_by(GameRow.id)
    ).all()
    return PartyDetail(
        party_id=party_row.id,
        players=list(players),
        game_ids=list(game_ids),
    )


def create_game(session: Session, party_id: int) -> int:
    if session.get(PartyRow, party_id) is None:
        raise PartyNotFoundError()
    game_row = GameRow(party_id=party_id)
    session.add(game_row)
    session.flush()
    players = session.scalars(
        select(PartyPlayerRow)
        .where(PartyPlayerRow.party_id == party_id)
        .order_by(PartyPlayerRow.position)
    ).all()
    players, position = [row.name for row in players], [row.position for row in players]
    for pos, player in zip(position, players):
        game_player_row = GamePlayerRow(game_id=game_row.id, position=pos, name=player)
        session.add(game_player_row)

    return game_row.id


def skip_hand(session: Session, game_id: int) -> None:
    position = _next_position(session, game_id)
    session.add(HandRow(game_id=game_id, kind="skip", position=position))


def penalize(session: Session, game_id: int, penalized_player: str) -> None:
    position = _next_position(session, game_id)
    session.add(
        HandRow(
            game_id=game_id,
            kind="penalty",
            position=position,
            penalized_player=penalized_player,
        )
    )


def add_blind_hand(session: Session, game_id: int, hand: Hand) -> None:
    hand_row = HandRow(
        game_id=game_id,
        declarer=hand.declarer,
        value=hand.value,
        position=_next_position(session, game_id),
        kind="blind_hand",
    )
    session.add(hand_row)
    session.flush()
    hand_points = []
    if hand.declarer in hand.no_tricks:
        hand_points.append(
            HandPointRow(
                hand_id=hand_row.id,
                player=hand.declarer,
                points=0,
                no_tricks=True,
            )
        )
    for player, points in hand.others.items():
        hand_points.append(
            HandPointRow(
                hand_id=hand_row.id,
                player=player,
                points=points,
                no_tricks=player in hand.no_tricks,
            )
        )
    session.add_all(hand_points)


def add_hand(session: Session, game_id: int, hand: Hand) -> None:
    hand_row = HandRow(
        game_id=game_id,
        declarer=hand.declarer,
        value=hand.value,
        position=_next_position(session, game_id),
        kind="hand",
    )
    session.add(hand_row)
    session.flush()
    hand_points = []
    if hand.declarer in hand.no_tricks:
        hand_points.append(
            HandPointRow(
                hand_id=hand_row.id,
                player=hand.declarer,
                points=0,
                no_tricks=True,
            )
        )
    for player, points in hand.others.items():
        hand_points.append(
            HandPointRow(
                hand_id=hand_row.id,
                player=player,
                points=points,
                no_tricks=player in hand.no_tricks,
            )
        )
    session.add_all(hand_points)


def load_game(session: Session, game_id: int) -> Game:
    if session.get(GameRow, game_id) is None:
        raise GameNotFoundError()
    players = [
        Player(row.name)
        for row in session.scalars(
            select(GamePlayerRow)
            .where(GamePlayerRow.game_id == game_id)
            .order_by(GamePlayerRow.position)
        ).all()
    ]
    game = Game(players)
    hand_rows = session.scalars(
        select(HandRow).where(HandRow.game_id == game_id).order_by(HandRow.position)
    ).all()
    for row in hand_rows:
        point_rows = session.scalars(
            select(HandPointRow).where(HandPointRow.hand_id == row.id)
        ).all()
        no_tricks = {hp.player for hp in point_rows if hp.no_tricks}
        others = {
            hp.player: hp.points for hp in point_rows if hp.player != row.declarer
        }
        if row.kind == "hand":
            if row.value is None:
                raise ValueError("Valoarea mâinii nu poate lipsi")
            if row.declarer is None:
                raise ValueError("Jucătorul care a jucat nu poate lipsi")
            hand = Hand(
                value=row.value,
                declarer=row.declarer,
                no_tricks=no_tricks,
                others=others,
            )
            game.play_hand(hand)
        elif row.kind == "blind_hand":
            if row.value is None:
                raise ValueError("Valoarea mâinii nu poate lipsi")
            if row.declarer is None:
                raise ValueError("Jucătorul care a jucat nu poate lipsi")
            hand = Hand(
                value=row.value,
                declarer=row.declarer,
                no_tricks=no_tricks,
                others=others,
            )
            game.play_blind_hand(hand)
        elif row.kind == "skip":
            game.skip_hand()
        elif row.kind == "penalty":
            if row.penalized_player is None:
                raise ValueError("Jucătorul penalizat nu poate lipsi")
            game.penalize(row.penalized_player)
        else:
            raise ValueError(f"Tip de mână necunoscut: {row.kind}")
    return game


def undo_last_hand(session: Session, game_id: int) -> None:
    if session.get(GameRow, game_id) is None:
        raise GameNotFoundError()

    hand_row = session.scalars(
        select(HandRow)
        .where(HandRow.game_id == game_id)
        .order_by(HandRow.position.desc())
    ).first()
    if hand_row is None:
        raise ValueError("Nu există nicio mână de anulat")
    hands_points = session.scalars(
        select(HandPointRow).where(HandPointRow.hand_id == hand_row.id)
    ).all()
    for hp in hands_points:
        session.delete(hp)
    session.delete(hand_row)


def delete_party(session: Session, party_id: int) -> None:
    if session.get(PartyRow, party_id) is None:
        raise PartyNotFoundError()
    game_ids = session.scalars(
        select(GameRow.id).where(GameRow.party_id == party_id)
    ).all()
    hands_ids = session.scalars(
        select(HandRow.id).where(HandRow.game_id.in_(game_ids))
    ).all()
    session.execute(delete(HandPointRow).where(HandPointRow.hand_id.in_(hands_ids)))
    session.execute(delete(HandRow).where(HandRow.game_id.in_(game_ids)))
    session.execute(delete(GamePlayerRow).where(GamePlayerRow.game_id.in_(game_ids)))
    session.execute(delete(GameRow).where(GameRow.party_id == party_id))
    session.execute(delete(PartyPlayerRow).where(PartyPlayerRow.party_id == party_id))
    session.execute(delete(PartyRow).where(PartyRow.id == party_id))


def delete_game(session: Session, game_id: int) -> None:
    if session.get(GameRow, game_id) is None:
        raise GameNotFoundError()
    hands_ids = session.scalars(
        select(HandRow.id).where(HandRow.game_id == game_id)
    ).all()
    session.execute(delete(HandPointRow).where(HandPointRow.hand_id.in_(hands_ids)))
    session.execute(delete(HandRow).where(HandRow.game_id == game_id))
    session.execute(delete(GamePlayerRow).where(GamePlayerRow.game_id == game_id))
    session.execute(delete(GameRow).where(GameRow.id == game_id))
