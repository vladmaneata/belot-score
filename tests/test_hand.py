from belot_score.hand import score_blind_hand, score_hand


def test_declarer_without_most_points_gets_bolt():
    points, declarer_bolted = score_hand(
        value=16, declarer="C", others={"A": 7, "B": 5}
    )
    assert points == {"A": 11, "B": 5, "C": 0}
    assert declarer_bolted is True


def test_score_hand_equal():
    points, declarer_bolted = score_hand(
        value=16, declarer="C", others={"A": 6, "B": 4}
    )
    assert points == {"A": 6, "B": 4, "C": 6}
    assert declarer_bolted is False


def test_declarer_in_blind_hand_gets_double_points():
    points, declarer_bolted = score_blind_hand(
        value=18, declarer="Noi", others={"Voi": 4}
    )
    assert points == {"Noi": 26, "Voi": 4}
    assert declarer_bolted is False


def test_declarer_in_blind_hand_gets_bolt():
    points, declarer_bolted = score_blind_hand(
        value=18, declarer="Noi", others={"Voi": 14}
    )
    assert points == {"Noi": 0, "Voi": 18}
    assert declarer_bolted is True
