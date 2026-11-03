from dataclasses import dataclass, field
from typing import Literal

from belot_score.hand import score_hand


class GameOverError(Exception):
    pass


@dataclass
class HandRecord:
    value: int
    declarer: str
    declarer_bolted: bool
    totals: dict[str, int]
    kind: Literal["hand"] = "hand"


@dataclass
class SkipRecord:
    totals: dict[str, int]
    kind: Literal["skip"] = "skip"


@dataclass
class PenaltyRecord:
    totals: dict[str, int]
    player: str
    kind: Literal["penalty"] = "penalty"


@dataclass
class Player:
    name: str
    score: int = 0
    bolts: int = 0

    def add_bolt(self) -> None:
        self.bolts += 1
        if self.bolts == 3:
            self.bolts = 0
            self.score -= 10


@dataclass
class Hand:
    value: int
    declarer: str
    no_tricks: set[str]
    others: dict[str, int]

    def __post_init__(self) -> None:
        for values in self.others.values():
            if values < 0:
                raise ValueError("Points for other players cannot be negative")
        if self.value <= 0:
            raise ValueError("Hand value must be positive")
        if sum(self.others.values()) > self.value:
            raise ValueError("Sum of others' points cannot exceed hand value")
        if self.declarer in self.others:
            raise ValueError("Declarer's points should not be written")
        for player in self.no_tricks:
            if (player not in self.others) and player != self.declarer:
                raise ValueError(
                    "No-tricks player must be in others or be the declarer"
                )
            if self.others.get(player, 0) != 0:
                raise ValueError("Players with no tricks should not have points")


@dataclass
class Game:
    players: list[Player]
    target: int = 101
    winner: Player | None = None
    history: list[HandRecord | SkipRecord | PenaltyRecord] = field(default_factory=list)

    def __post_init__(self) -> None:
        if len(self.players) not in (2, 3, 4):
            raise ValueError("A game must have 2, 3, or 4 players")
        player_names = [player.name for player in self.players]
        for name in player_names:
            if not name.strip():
                raise ValueError("Player names cannot be empty")
        if len(player_names) != len(set(player_names)):
            raise ValueError("Player names must be unique")

    def play_hand(self, hand: Hand) -> None:
        if self.winner is not None:
            raise GameOverError("Cannot play hand after the game has a winner")
        players_in_hand = {hand.declarer} | set(hand.others.keys())
        players_in_game = {player.name for player in self.players}
        if players_in_hand != players_in_game:
            raise ValueError("Some players in the hand are not in the game")
        points, declarer_bolted = score_hand(hand.value, hand.declarer, hand.others)
        bolted = declarer_bolted and hand.declarer not in hand.no_tricks
        if bolted:
            for player in self.players:
                if player.name == hand.declarer:
                    player.add_bolt()
        for player in self.players:
            if player.name in hand.no_tricks:
                player.score -= 10
            elif player.name in points:
                player.score += points[player.name]
        self._maybe_set_winner()
        self.history.append(
            HandRecord(
                value=hand.value,
                declarer=hand.declarer,
                declarer_bolted=bolted,
                totals={player.name: player.score for player in self.players},
            )
        )

    def skip_hand(self) -> None:
        if self.winner is not None:
            raise GameOverError("Cannot skip hand after the game has a winner")
        self.history.append(
            SkipRecord(totals={player.name: player.score for player in self.players})
        )

    def penalize(self, player_name: str) -> None:
        if self.winner is not None:
            raise GameOverError("Cannot apply penalty after the game has a winner")
        if player_name not in {player.name for player in self.players}:
            raise ValueError("Player not found in the game")
        for player in self.players:
            if player.name == player_name:
                player.score -= 10
                break
        self.history.append(
            PenaltyRecord(
                totals={player.name: player.score for player in self.players},
                player=player_name,
                kind="penalty",
            )
        )

    def _maybe_set_winner(self) -> None:
        winners = []
        for player in self.players:
            if player.score >= self.target:
                winners.append(player)
        if len(winners) == 1:
            self.winner = winners[0]
        elif len(winners) > 1:
            self.target += 50

    @property
    def dealer(self) -> str:
        dealer_index = (len(self.history)) % len(self.players)
        return self.players[dealer_index].name
