from belot_score.hand import score_hand


def test_score_hand():
    points, declarer_bolted = score_hand(value=16, declarer="C", others={"A": 7, "B": 5})
    assert points == {"A": 11, "B": 5, "C": 0}
    assert declarer_bolted is True