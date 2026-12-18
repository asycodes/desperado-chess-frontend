// Shape of GET /api/matches/{code}/report. The report itself is built by the coach service (version 4).

export type ReportStatus = "PENDING" | "READY" | "FAILED";

export interface ReportView {
  matchId: string;
  status: ReportStatus;
  report: MatchReport | null;
}

export interface MatchReport {
  version: number;
  matchId: string;
  standings: { playerId: number; name: string; score: number; rank: number; bot: boolean }[];
  players: PlayerStats[];
  awards: Award[];
  commentary: { headline: string; quips: Quip[] };
  meta: { movesAnalysed: number; analysisMs: number; commentary?: CommentaryMeta }; // no commentary before version 4
  mcp?: McpAccess;
}

// Read-only access to this match for the player's own AI client.
export interface McpAccess {
  url: string;
  token: string;
  expiresAt: string; // ISO 8601
}

export interface CommentaryMeta {
  provider: string; // "none" when no LLM was used
  model: string | null;
  toolCalls: number;
  llmMs: number;
  retried: boolean;
  fallbacks: number; // lines where a template replaced the LLM's
}

export interface PlayerStats {
  playerId: number;
  name: string;
  bot: boolean;
  score: number;
  rank: number;
  moves: number;
  accuracy: number | null; // null when the player made too few moves to rate
  blunders: number;
  mistakes: number;
  inaccuracies: number;
  captures: number;
  bountyCaptures: number;
  checkmates: number;
  timeouts: number;
  medianThinkMs: number | null;
  worstMove: Moment | null;
}

export interface Moment {
  id: string;
  kind: string;
  playerId: number;
  boardId: number;
  gameNumber: number;
  moveNumber: number;
  san: string;
  bestSan: string | null;
  winDrop: number;
}

export interface Award {
  id: string;
  title: string;
  playerId: number;
  value: string;
  reason: string;
}

export interface Quip {
  playerId: number;
  text: string;
  facts: string[];
  source: string; // "llm" or "template"
}
