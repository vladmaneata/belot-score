export type Player = {
  name: string;
  score: number;
  bolts: number;
};

export type PartySummary = {
  party_id: number;
  players: string[];
  number_of_games: number;
};
export type Games = {
  game_id: number;
  winner: string | null;
};
export type PartyGames = {
  party_id: number;
  games: Games[];
  players: string[];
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

export type BlindHandRecord = {
  value: number;
  declarer: string;
  declarer_bolted: boolean;
  totals: Record<string, number>;
  kind: "blind_hand";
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

export type HistoryRow =
  HandRecord | SkipRecord | PenaltyRecord | BlindHandRecord;
