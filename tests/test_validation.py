import pytest

from belot_score.game import Game, GameOverError, Hand, Player


def test_game_rejects_play_after_winner():
    players = [Player("A"), Player("B"), Player("C")]
    game = Game(players, winner=players[1])
    with pytest.raises(GameOverError):
        game.play_hand(
            Hand(value=16, declarer="A", no_tricks=set(), others={"B": 0, "C": 0})
        )


def test_hand_rejects_negative_points_in_others():
    with pytest.raises(ValueError):
        Hand(value=16, declarer="A", no_tricks=set(), others={"B": -1})


def test_hand_rejects_non_positive_value():
    with pytest.raises(ValueError):
        Hand(value=0, declarer="A", no_tricks=set(), others={"B": 0})


def test_hand_rejects_others_points_greater_than_value():
    with pytest.raises(ValueError):
        Hand(value=10, declarer="A", no_tricks=set(), others={"B": 11})


def test_hand_rejects_declarer_in_others():
    with pytest.raises(ValueError):
        Hand(value=16, declarer="A", no_tricks=set(), others={"A": 0})


def test_hand_rejects_unknown_no_tricks_player():
    with pytest.raises(ValueError):
        Hand(value=16, declarer="A", no_tricks={"C"}, others={"B": 0})


def test_hand_rejects_points_for_no_tricks_player():
    with pytest.raises(ValueError):
        Hand(value=16, declarer="A", no_tricks={"B"}, others={"B": 1})


def test_game_rejects_hand_with_different_players():
    game = Game([Player("A"), Player("B"), Player("C")])
    hand = Hand(value=16, declarer="A", no_tricks=set(), others={"B": 0})

    with pytest.raises(ValueError):
        game.play_hand(hand)


def test_declarer_in_no_tricks_loses_ten_without_a_bolt():
    players = [Player("A"), Player("B"), Player("C")]
    game = Game(players)
    hand = Hand(value=16, declarer="A", no_tricks={"A"}, others={"B": 10, "C": 6})

    game.play_hand(hand)

    assert {player.name: player.score for player in players} == {
        "A": -10,
        "B": 10,
        "C": 6,
    }
    assert {player.name: player.bolts for player in players} == {
        "A": 0,
        "B": 0,
        "C": 0,
    }


@pytest.mark.parametrize("name", ["", " ", "      "])
def test_game_rejects_empty_player_names(name):
    with pytest.raises(ValueError):
        Game([Player("A"), Player(name), Player("C")])


def test_game_rejects_duplicate_player_names():
    with pytest.raises(ValueError):
        Game([Player("A"), Player("B"), Player("A")])


def test_game_rejects_invalid_number_of_players():
    with pytest.raises(ValueError):
        Game([Player("A")])
    with pytest.raises(ValueError):
        Game([Player("A"), Player("B"), Player("C"), Player("D"), Player("E")])
