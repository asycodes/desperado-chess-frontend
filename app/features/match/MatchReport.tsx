import { useEffect, useState } from "react";
import type { Award, MatchReport as Report, PlayerStats, ReportView } from "~/types/report";
import { PLAYER_MARKS } from "~/types";
import type { SeatScore } from "~/types/match";
import { useGetMatchReportQuery } from "./reportApi";

const POLL_MS = 2000;
const GIVE_UP_MS = 3 * 60 * 1000; //to consider free deployment connection lag

interface Props {
  roomCode: string;
  myPlayerId?: number;
  seats?: SeatScore[];
}

// Polls until the report is READY or FAILED. A 404 right after the match ends just means the
// backend hasn't registered the report yet, so it keeps trying until GIVE_UP_MS.
export function MatchReport({ roomCode, myPlayerId, seats }: Props) {
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [roomCode]);

  // The poll interval can't read `data` from the same hook call, so "finished" is kept in state.
  const [finished, setFinished] = useState(false);
  const { data, isError } = useGetMatchReportQuery(roomCode, {
    pollingInterval: finished || timedOut ? 0 : POLL_MS,
  });
  useEffect(() => {
    if (data?.status === "READY" || data?.status === "FAILED") setFinished(true);
  }, [data?.status]);

  if (timedOut && !finished) {
    return <ReportShell>The coach didn't answer this time, so there's no report for this match.</ReportShell>;
  }
  return <MatchReportView view={isError ? undefined : data} myPlayerId={myPlayerId} seats={seats} />;
}


interface ViewProps {
  view?: ReportView;
  myPlayerId?: number;
  seats?: SeatScore[];
}

export function MatchReportView({ view, myPlayerId, seats }: ViewProps) {
  if (!view || view.status === "PENDING") {
    return (
      <ReportShell>
        <p className="m-0 dither-bg border-2 border-main px-3 py-2 font-pixel text-xs text-secondary">
          <span className="animate-pulse">ANALYSING EVERY MOVE…</span>
        </p>
      </ReportShell>
    );
  }
  if (view.status === "FAILED" || !view.report) {
    return (
      <ReportShell>
        <p className="m-0 border-2 border-dashed border-main px-3 py-2 font-pixel text-xs">! COULDN'T ANALYSE THIS MATCH</p>
      </ReportShell>
    );
  }
  return <ReadyReport report={view.report} myPlayerId={myPlayerId} seats={seats} />;
}

function ReportShell({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-label="results"
      aria-live="polite"
      className="flex flex-col gap-3 border-2 border-main bg-card p-4 pixel-shadow"
    >
      <h2 className="m-0 font-pixel text-xs text-secondary">RESULTS</h2>
      {children}
    </section>
  );
}

function ReadyReport({ report, myPlayerId, seats }: { report: Report; myPlayerId?: number; seats?: SeatScore[] }) {
  const statsById = new Map(report.players.map((p) => [p.playerId, p]));
  const quipById = new Map(report.commentary.quips.map((q) => [q.playerId, q.text]));
  const hasAiComments = report.commentary.quips.some((q) => q.source === "llm");
  const markById = new Map((seats ?? []).map((s) => [s.playerId, PLAYER_MARKS[s.position]]));

  return (
    <ReportShell>
      <p className="m-0 font-mono text-lg font-bold leading-snug">{report.commentary.headline}</p>

      <ol className="m-0 flex list-none flex-col gap-2.5 p-0 lg:grid lg:grid-cols-2">
        {report.standings.map((s) => (
          <PlayerCard
            key={s.playerId}
            rank={s.rank}
            name={s.name}
            mark={markById.get(s.playerId)}
            score={s.score}
            isMe={s.playerId === myPlayerId}
            stats={statsById.get(s.playerId)}
            awards={report.awards.filter((a) => a.playerId === s.playerId)}
            quip={quipById.get(s.playerId)}
          />
        ))}
      </ol>

      <p className="m-0 font-pixel text-[10px] text-secondary">
        {report.meta.movesAnalysed} MOVES CHECKED WITH STOCKFISH
        {hasAiComments
          ? " · COMMENTS BY AI, FACT-CHECKED"
          : ` IN ${(report.meta.analysisMs / 1000).toFixed(1)}S`}
      </p>
    </ReportShell>
  );
}

interface CardProps {
  rank: number;
  name: string;
  mark?: string;
  score: number;
  isMe: boolean;
  stats?: PlayerStats;
  awards: Award[];
  quip?: string;
}

function PlayerCard({ rank, name, mark, score, isMe, stats, awards, quip }: CardProps) {
  return (
    <li
      className={`flex flex-col gap-2 bg-card p-3
        ${isMe ? "border-4 border-main pixel-shadow" : "border-2 border-secondary"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span className="font-pixel text-xs">#{rank}</span>
          {mark && <span className="text-lg leading-none" aria-hidden="true">{mark}</span>}
          <span className="truncate font-mono text-sm font-bold">
            {name}
            {isMe && " (you)"}
          </span>
        </span>
        <span className="shrink-0 font-pixel text-xs">
          {score} PTS
          {stats?.accuracy != null && <span className="text-secondary"> · {stats.accuracy}%</span>}
        </span>
      </div>

      {awards.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {awards.map((a) => (
            <li key={a.id} title={a.reason} className="bg-main px-1.5 py-0.5 font-pixel text-[11px] text-bg">
              {a.title.toUpperCase()} · {a.value}
            </li>
          ))}
        </ul>
      )}

      {quip && <p className="m-0 font-mono text-sm">“{quip}”</p>}

      {stats && <p className="m-0 font-pixel text-[10px] text-secondary">{statsLine(stats)}</p>}
    </li>
  );
}

export function statsLine(s: PlayerStats): string {
  const parts = [`${s.moves} moves`, `${s.captures} captures`, `${s.blunders} blunders`];
  if (s.timeouts > 0) parts.push(`${s.timeouts} timeouts`);
  if (s.medianThinkMs != null) parts.push(`${(s.medianThinkMs / 1000).toFixed(1)} s per move`);
  if (s.worstMove) {
    const best = s.worstMove.bestSan ? ` (best: ${s.worstMove.bestSan})` : "";
    parts.push(`worst move ${s.worstMove.san}${best}`);
  }
  return parts.join(" · ");
}
