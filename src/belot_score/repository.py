from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from belot_score.db import GamePlayerRow, GameRow, HandPointRow, HandRow
from belot_score.game import Game, Hand, Player


@dataclass
class GameNotFoundError(Exception):
    pass


def create_game(session: Session, players: list[str]) -> int:
    game_row = GameRow()
    session.add(game_row)
    session.flush()
    for position, player in enumerate(players):
        game_player_row = GamePlayerRow(
            game_id=game_row.id, position=position, name=player
        )
        session.add(game_player_row)
    return game_row.id


def add_hand(session: Session, game_id: int, hand: Hand) -> None:
    hand_row = HandRow(
        game_id=game_id,
        declarer=hand.declarer,
        value=hand.value,
        position=session.scalar(
            select(func.count()).select_from(HandRow).where(HandRow.game_id == game_id)
        ),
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
        hand = Hand(
            value=row.value,
            declarer=row.declarer,
            no_tricks=no_tricks,
            others=others,
        )
        game.play_hand(hand)

    return game
