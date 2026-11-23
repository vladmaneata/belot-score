import pytest

from belot_score.game import (
    BlindHandRecord,
    Game,
    GameOverError,
    Hand,
    HandRecord,
    PenaltyRecord,
    Player,
    SkipRecord,
)


def blind_game(score_a: int, score_b: int) -> Game:
    return Game([Player("A", score_a), Player("B", score_b)])


def blind_hand(**overrides) -> Hand:
    data = {"value": 162, "declarer": "A", "no_tricks": set(), "others": {"B": 0}}
    data.update(overrides)
    return Hand(**data)


def fake_blind_score(monkeypatch, points, declarer_bolted=False):
    monkeypatch.setattr(
        "belot_score.game.score_blind_hand",  # modulul unde e importat
        lambda value, declarer, others: (points, declarer_bolted),
    )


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


def test_winner_is_set_when_target_reached():
    players = [Player("A", 95), Player("B", 90), Player("C", 80)]
    game = Game(players)
    hand = Hand(value=16, declarer="A", no_tricks=set(), others={"B": 5, "C": 0})
    game.play_hand(hand)
    assert game.winner is not None
    assert game.winner.name == "A"


def test_target_increases_when_multiple_winners():
    players = [Player("A", 95), Player("B", 100), Player("C", 80)]
    game = Game(players)
    hand = Hand(value=16, declarer="A", no_tricks=set(), others={"B": 5, "C": 0})
    game.play_hand(hand)
    assert game.winner is None
    assert game.target == 151


def test_no_winner_when_target_not_reached():
    players = [Player("A", 50), Player("B", 60), Player("C", 70)]
    game = Game(players)
    hand = Hand(value=16, declarer="A", no_tricks=set(), others={"B": 5, "C": 0})
    game.play_hand(hand)
    assert game.winner is None
    assert game.target == 101


def test_history_records_hand():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    hand = Hand(value=25, declarer="C", no_tricks={"B"}, others={"A": 10, "B": 0})
    game.play_hand(hand)
    assert len(game.history) == 1
    record = game.history[0]
    assert record == HandRecord(
        value=25, declarer="C", declarer_bolted=False, totals={"A": 30, "B": 5, "C": 45}
    )


def test_history_records_more_than_one_hand():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    hand1 = Hand(value=25, declarer="C", no_tricks={"B"}, others={"A": 10, "B": 0})
    hand2 = Hand(value=16, declarer="A", no_tricks=set(), others={"B": 5, "C": 0})
    game.play_hand(hand1)
    game.play_hand(hand2)
    assert len(game.history) == 2
    record1 = game.history[0]
    record2 = game.history[1]
    assert record1 == HandRecord(
        value=25, declarer="C", declarer_bolted=False, totals={"A": 30, "B": 5, "C": 45}
    )
    assert record2 == HandRecord(
        value=16,
        declarer="A",
        declarer_bolted=False,
        totals={"A": 41, "B": 10, "C": 45},
    )


def test_history_records_declarer_bolted():
    players = [Player("A", 20), Player("B", 15), Player("C", 30, bolts=2)]
    game = Game(players)
    hand = Hand(value=16, declarer="C", no_tricks=set(), others={"A": 10, "B": 0})
    game.play_hand(hand)
    assert len(game.history) == 1
    record = game.history[0]
    assert record == HandRecord(
        value=16, declarer="C", declarer_bolted=True, totals={"A": 36, "B": 15, "C": 20}
    )


def test_history_records_no_tricks_penalty():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    hand = Hand(value=16, declarer="A", no_tricks={"B"}, others={"B": 0, "C": 5})
    game.play_hand(hand)
    assert len(game.history) == 1
    record = game.history[0]
    assert record == HandRecord(
        value=16, declarer="A", declarer_bolted=False, totals={"A": 31, "B": 5, "C": 35}
    )


def test_history_records_notricks_insteadof_bolted():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    hand = Hand(value=16, declarer="B", no_tricks={"B"}, others={"A": 10, "C": 6})
    game.play_hand(hand)
    assert len(game.history) == 1
    record = game.history[0]
    assert record == HandRecord(
        value=16, declarer="B", declarer_bolted=False, totals={"A": 30, "B": 5, "C": 36}
    )


def test_dealer_rotates_correctly_for_two_players():
    players = [Player("A"), Player("B")]
    game = Game(players)
    assert game.dealer == "A"
    hand1 = Hand(value=10, declarer="A", no_tricks=set(), others={"B": 5})
    game.play_hand(hand1)
    assert game.dealer == "B"
    hand2 = Hand(value=10, declarer="B", no_tricks=set(), others={"A": 5})
    game.play_hand(hand2)
    assert game.dealer == "A"


def test_dealer_rotates_correctly_for_three_players():
    players = [Player("A"), Player("B"), Player("C")]
    game = Game(players)
    assert game.dealer == "A"
    hand1 = Hand(value=16, declarer="A", no_tricks=set(), others={"B": 5, "C": 5})
    game.play_hand(hand1)
    assert game.dealer == "B"
    hand2 = Hand(value=16, declarer="B", no_tricks=set(), others={"A": 5, "C": 5})
    game.play_hand(hand2)
    assert game.dealer == "C"
    hand3 = Hand(value=16, declarer="C", no_tricks=set(), others={"A": 5, "B": 5})
    game.play_hand(hand3)
    assert game.dealer == "A"


def test_dealer_rotates_correctly_for_four_players():
    players = [Player("A"), Player("B"), Player("C"), Player("D")]
    game = Game(players)
    assert game.dealer == "A"
    hand1 = Hand(
        value=16, declarer="A", no_tricks=set(), others={"B": 5, "C": 5, "D": 5}
    )
    game.play_hand(hand1)
    assert game.dealer == "B"
    hand2 = Hand(
        value=16, declarer="B", no_tricks=set(), others={"A": 5, "C": 5, "D": 5}
    )
    game.play_hand(hand2)
    assert game.dealer == "C"
    hand3 = Hand(
        value=16, declarer="C", no_tricks=set(), others={"A": 5, "B": 5, "D": 5}
    )
    game.play_hand(hand3)
    assert game.dealer == "D"
    hand4 = Hand(
        value=16, declarer="D", no_tricks=set(), others={"A": 5, "B": 5, "C": 5}
    )
    game.play_hand(hand4)
    assert game.dealer == "A"


def test_skip_hand_records_skip():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    game.skip_hand()
    assert len(game.history) == 1
    record = game.history[0]
    assert record == SkipRecord(totals={"A": 20, "B": 15, "C": 30})
    assert record.kind == "skip"
    assert game.dealer == "B"


def test_skip_after_game_over_raises():
    players = [Player("A"), Player("B")]
    game = Game(players)
    game.winner = players[0]
    with pytest.raises(GameOverError):
        game.skip_hand()


def test_penalty_records_penalty():
    players = [Player("A", 20), Player("B", 15), Player("C", 30)]
    game = Game(players)
    game.penalize("B")
    assert len(game.history) == 1
    record = game.history[0]
    assert record == PenaltyRecord(
        totals={"A": 20, "B": 5, "C": 30}, player="B", kind="penalty"
    )
    assert game.dealer == "B"


def test_penalty_after_game_over_raises():
    players = [Player("A"), Player("B")]
    game = Game(players)
    game.winner = players[0]
    with pytest.raises(GameOverError):
        game.penalize("B")


def test_penalty_for_nonexistent_player_raises():
    players = [Player("A"), Player("B")]
    game = Game(players)
    with pytest.raises(ValueError):
        game.penalize("C")


def test_blind_requires_two_players():
    game = Game([Player("A", 60), Player("B", 20), Player("C", 10)])
    hand = Hand(value=16, declarer="A", no_tricks=set(), others={"B": 0, "C": 0})
    with pytest.raises(ValueError):
        game.play_blind_hand(hand)


def test_blind_requires_a_team_over_50():
    game = blind_game(40, 10)
    with pytest.raises(ValueError):
        game.play_blind_hand(blind_hand())


def test_blind_rejected_when_difference_below_20():
    game = blind_game(70, 55)
    with pytest.raises(ValueError):
        game.play_blind_hand(blind_hand())


def test_blind_allowed_when_difference_is_exactly_20(monkeypatch):
    fake_blind_score(monkeypatch, {"A": 10, "B": 10})
    game = blind_game(70, 50)
    game.play_blind_hand(blind_hand())
    assert len(game.history) == 1


def test_blind_after_game_over_raises():
    game = blind_game(120, 20)
    game.winner = game.players[0]
    with pytest.raises(GameOverError):
        game.play_blind_hand(blind_hand())


def test_blind_rejects_players_not_in_game():
    game = blind_game(60, 20)
    with pytest.raises(ValueError):
        game.play_blind_hand(blind_hand(declarer="C"))


def test_blind_adds_points_to_totals(monkeypatch):
    fake_blind_score(monkeypatch, {"A": 30, "B": 20})
    game = blind_game(60, 20)
    game.play_blind_hand(blind_hand())
    result = {player.name: player.score for player in game.players}
    assert result == {"A": 90, "B": 40}


def test_blind_history_records_hand(monkeypatch):
    fake_blind_score(monkeypatch, {"A": 30, "B": 20})
    game = blind_game(60, 20)
    game.play_blind_hand(blind_hand(value=50))
    assert len(game.history) == 1
    assert game.history[0] == BlindHandRecord(
        value=50, declarer="A", declarer_bolted=False, totals={"A": 90, "B": 40}
    )


def test_blind_declarer_bolted_adds_two_bolts(monkeypatch):
    fake_blind_score(monkeypatch, {"A": 0, "B": 16}, declarer_bolted=True)
    game = blind_game(60, 20)
    game.play_blind_hand(blind_hand())
    result = {player.name: player.bolts for player in game.players}
    assert result == {"A": 2, "B": 0}
    assert game.history[0].declarer_bolted is True


def test_blind_no_tricks_instead_of_bolted(monkeypatch):
    fake_blind_score(monkeypatch, {"A": 0, "B": 16}, declarer_bolted=True)
    game = blind_game(60, 20)
    game.play_blind_hand(blind_hand(no_tricks={"A"}))
    assert game.players[0].bolts == 0
    assert game.players[0].score == 50
    assert game.history[0].declarer_bolted is False


def test_blind_no_tricks_subtracts_ten_instead_of_points(monkeypatch):
    fake_blind_score(monkeypatch, {"A": 30, "B": 20})
    game = blind_game(60, 20)
    game.play_blind_hand(blind_hand(no_tricks={"B"}))
    result = {player.name: player.score for player in game.players}
    assert result == {"A": 90, "B": 10}


def test_blind_winner_is_set_when_target_reached(monkeypatch):
    fake_blind_score(monkeypatch, {"A": 50, "B": 0})
    game = blind_game(60, 20)
    game.play_blind_hand(blind_hand())
    assert game.winner is not None
    assert game.winner.name == "A"
