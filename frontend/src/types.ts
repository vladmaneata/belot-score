export type Player = {
  name: string;
  score: number;
  bolts: number;
};

export type Game = {
  players: Player[];
  target: number;
  history: HistoryRow[];
  winner: Player | null;
};

export type HandRecord = {
  value: number;
  declarer: string;
  declarer_bolted: boolean;
  totals: Record<string, number>;
  kind: "hand";
};

export type SkipRecord = {
  totals: Record<string, number>;
  kind: "skip";
};

export type PenaltyRecord = {
  totals: Record<string, number>;
  player: string;
  kind: "penalty";
};

export type HistoryRow = HandRecord | SkipRecord | PenaltyRecord;
