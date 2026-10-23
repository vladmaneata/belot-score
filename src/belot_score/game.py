from dataclasses import dataclass

from belot_score.hand import score_hand


@dataclass
class Player:
    name: str
    score: int = 0
    bolts: int = 0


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
                    player.bolts += 1
        for player in self.players:
            if player.name in hand.no_tricks:
                player.score -= 10
            elif player.name in points:
                player.score += points[player.name]
