from dataclasses import dataclass, field
from typing import Literal

from belot_score.hand import score_blind_hand, score_hand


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
class BlindHandRecord:
    value: int
    declarer: str
    declarer_bolted: bool
    totals: dict[str, int]
    kind: Literal["blind_hand"] = "blind_hand"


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
                raise ValueError("Punctele celorlalți jucători nu pot fi negative")
        if self.value <= 0:
            raise ValueError("Valoarea mâinii trebuie să fie pozitivă")
        if sum(self.others.values()) > self.value:
            raise ValueError(
                "Suma punctelor celorlalți jucători nu poate depăși valoarea mâinii"
            )
        if self.declarer in self.others:
            raise ValueError(
                "Punctele jucătorului care a făcut joaca nu trebuie introduse"
            )
        for player in self.no_tricks:
            if (player not in self.others) and player != self.declarer:
                raise ValueError(
                    "Jucătorul fără nicio levată trebuie să fie unul dintre ceilalți jucători sau cel care a făcut joaca"
                )
            if self.others.get(player, 0) != 0:
                raise ValueError(
                    "Jucătorii fără nicio levată nu trebuie să aibă puncte"
                )


@dataclass
class Game:
    players: list[Player]
    target: int = 101
    winner: Player | None = None
    history: list[HandRecord | SkipRecord | PenaltyRecord | BlindHandRecord] = field(
        default_factory=list
    )

    def __post_init__(self) -> None:
        if len(self.players) not in (2, 3, 4):
            raise ValueError("O partidă trebuie să aibă 2, 3 sau 4 jucători")
        player_names = [player.name for player in self.players]
        for name in player_names:
            if not name.strip():
                raise ValueError("Numele jucătorilor nu pot fi goale")
        if len(player_names) != len(set(player_names)):
            raise ValueError("Numele jucătorilor trebuie să fie distincte")

    def play_hand(self, hand: Hand) -> None:
        if self.winner is not None:
            raise GameOverError("Cannot play hand after the game has a winner")
        players_in_hand = {hand.declarer} | set(hand.others.keys())
        players_in_game = {player.name for player in self.players}
        if players_in_hand != players_in_game:
            raise ValueError("Unii jucători din mână nu participă la partidă")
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

    def play_blind_hand(self, hand: Hand) -> None:
        if self.winner is not None:
            raise GameOverError("Cannot play hand after the game has a winner")
        if len(self.players) != 2:
            raise ValueError("Blind-mode e disponibil doar in 2 vs 2")
        if max(p.score for p in self.players) <= 50:
            raise ValueError(
                "Blind Mode e disponibil numai dupa ce cel putin o ecipa a trecut de 50 puncte"
            )
        if abs(self.players[0].score - self.players[1].score) < 20:
            raise ValueError(
                "Blind-mode e disponibil doar cand diferenta e mai mare de 20"
            )
        players_in_hand = {hand.declarer} | set(hand.others.keys())
        players_in_game = {player.name for player in self.players}
        if players_in_hand != players_in_game:
            raise ValueError("Unii jucători din mână nu participă la partidă")
        points, declarer_bolted = score_blind_hand(
            hand.value, hand.declarer, hand.others
        )
        bolted = declarer_bolted and hand.declarer not in hand.no_tricks
        if bolted:
            for player in self.players:
                if player.name == hand.declarer:
                    player.add_bolt()
                    player.add_bolt()
        for player in self.players:
            if player.name in hand.no_tricks:
                player.score -= 10
            elif player.name in points:
                player.score += points[player.name]
        self._maybe_set_winner()
        self.history.append(
            BlindHandRecord(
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
            raise ValueError("Jucătorul nu a fost găsit în partidă")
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
        if len(self.players) == 2:
            dealer_index = (len(self.history)) % len(self.players)
        dealer_index = (len(self.history)) % len(self.players)
        return self.players[dealer_index].name
