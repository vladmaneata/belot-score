def score_hand(
    value: int, declarer: str, others: dict[str, int]
) -> tuple[dict[str, int], bool]:
    d = dict(others)
    declarer_bolted = False
    declarer_points = value - sum(d.values())
    if declarer_points >= max(d.values()):
        d[declarer] = declarer_points
    else:
        declarer_bolted = True
        d[declarer] = 0
        leader = max(d, key=lambda k: d[k])
        d[leader] += declarer_points
    return d, declarer_bolted


def score_blind_hand(
    value: int, declarer: str, others: dict[str, int]
) -> tuple[dict[str, int], bool]:
    d = dict(others)
    bonus = value - 16
    value = 16
    declarer_bolted = False
    declarer_points = value - sum(d.values())
    if declarer_points >= max(d.values()):
        d[declarer] = 2 * declarer_points + bonus
    else:
        declarer_bolted = True
        d[declarer] = 0
        leader = max(d, key=lambda k: d[k])
        d[leader] += declarer_points + bonus
    return d, declarer_bolted
