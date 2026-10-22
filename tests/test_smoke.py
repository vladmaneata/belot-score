import belot_score


def test_main() -> None:
    assert hasattr(belot_score, "main")
    assert callable(belot_score.main)
