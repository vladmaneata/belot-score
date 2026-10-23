from dataclasses import dataclass

from belot_score.hand import score_hand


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


@dataclass
class Game:
    players: list[Player]
    target: int = 101
    winner: Player | None = None

    def play_hand(self, hand: Hand) -> None:
        points, declarer_bolted = score_hand(hand.value, hand.declarer, hand.others)
        if declarer_bolted:
            for player in self.players:
                if player.name == hand.declarer:
                    player.add_bolt()
        for player in self.players:
            if player.name in hand.no_tricks:
                player.score -= 10
            elif player.name in points:
                player.score += points[player.name]
        self._maybe_set_winner()

    def _maybe_set_winner(self) -> None:
        winners = []
        for player in self.players:
            if player.score >= self.target:
                winners.append(player)
        if len(winners) == 1:
            self.winner = winners[0]
        elif len(winners) > 1:
            self.target += 50
