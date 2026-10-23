from belot_score.game import Game, Hand, Player


def test_no_tricks_subtracts_ten_from_total():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    hand = Hand(value=25, declarer="C", no_tricks={"B"}, others={"A": 10, "B": 0})
    game.play_hand(hand)
    result = {player.name: player.score for player in game.players}
    assert result == {"A": 30, "B": 5, "C": 45}


def test_declarer_bolted_increments_bolts():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    hand = Hand(value=16, declarer="C", no_tricks=set(), others={"A": 10, "B": 0})
    game.play_hand(hand)
    result = {player.name: player.bolts for player in game.players}
    assert result == {"A": 0, "B": 0, "C": 1}


def test_declarer_bolted_resets_bolts_and_subtracts_score():
    players = [Player("A", 20), Player("B", 15), Player("C", 30, bolts=2)]
    game = Game(players)
    hand = Hand(value=16, declarer="C", no_tricks=set(), others={"A": 10, "B": 0})
    game.play_hand(hand)
    result_bolts = {player.name: player.bolts for player in game.players}
    result_score = {player.name: player.score for player in game.players}
    assert result_bolts == {"A": 0, "B": 0, "C": 0}
    assert result_score == {"A": 36, "B": 15, "C": 20}
