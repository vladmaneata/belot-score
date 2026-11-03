Belot score keeper — v1 (MVP)

Scope
- 3 or 4 players, each playing for themselves, teams (2 vs 2).
- Out of scope for v1: card combinations, custom rules.

Entering a hand
- Enter the hand value V (e.g. 16).
- Choose the declarer D (the player who took the game).
- Enter points for every player except D.
- A non-declarer may be marked "no tricks": 0 points in the hand, -10 to total.
- D's points are computed: V minus the sum of the other players' points.

Declarer rule
- D succeeds if D's points >= every other player's points (a tie counts as success).
- If D fails: D gets 0 and one bolt; D's points go to the other
  player with the most points in that hand.

Bolts
- Each player has a bolt counter.
- On the 3rd bolt: -10 to total, counter resets to 0.

Dealer, skips and penalties
- The game records who deals first. The dealer moves to the next player
  after every event: a played hand, a skip or a penalty.
- Skip: the hand is not played; scores do not change; the next player deals.
- Penalty: one player gets -10; the others get nothing; the next player deals.
- Every event is one row in the score sheet. After each full cycle
  (every player has dealt once), the sheet shows a thicker line.
- The current dealer is shown on the screen.

End of game
- Target starts at 101.
- After each hand:
  - exactly one player has total >= target -> that player wins;
  - more than one player has total >= target -> target += 50, play on;
  - nobody -> play on.
- The target rises at most once per hand (two players far above the
  target is not possible with real hand values).
- Once a winner is set, the game is closed: any new hand is rejected.

Hand history
- After each hand, the game records: the hand value, the declarer,
  whether the declarer got a bolt, and every player's total after the hand.
- The history is shown as a score sheet, one row per hand.

Open questions (decide later)
- If D fails and two other players tie for most points, who gets D's points?
- Input validation: allowed hand values, declarer not in `others`,
  no negative points.
- Assumption to confirm: a declarer with no tricks gets -10 but no bolt.
- Idea: "rule violation" button, also -10.
- Possible validation: if the declarer is in no_tricks, the others'
  points must sum to the hand value.
- Undo last hand: a button that reverts the most recent hand, in case
  of a typo. Needs hand history.  