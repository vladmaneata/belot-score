def apply_hand(
    totals: dict[str, int], hand_points: dict[str, int], no_tricks: set[str]
) -> dict[str, int]:
    new_totals = totals.copy()
    for player in no_tricks:
        new_totals[player] -= 10
    for player, points in hand_points.items():
        new_totals[player] += points
    return new_totals
