from belot_score.game import apply_hand


def test_no_tricks_subtracts_ten_from_total():
    totals = {"A": 20, "B": 15, "C": 30}
    hand_points = {"A": 10, "B": 0, "C": 15}
    no_tricks = {"B"}
    result = apply_hand(totals, hand_points, no_tricks)
    assert result == {"A": 30, "B": 5, "C": 45}
