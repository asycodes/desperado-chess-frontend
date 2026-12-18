import type { Route } from "./+types/results";
import { Link, Navigate } from "react-router";

import { useGetMatchQuery } from "~/features/match/matchApi";
import { MatchReport } from "~/features/match/MatchReport";
import { McpAccess } from "~/features/match/McpAccess";
import { reportApi } from "~/features/match/reportApi";
import { Scoreboard } from "~/features/match/Scoreboard";
import { useAppSelector } from "~/store/hooks";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="paper min-h-screen bg-bg text-main">
      <div className="mx-auto flex max-w-md flex-col gap-3 px-4 pb-6 pt-4 lg:max-w-6xl">{children}</div>
    </main>
  );
}

export default function ResultsPage({ params }: Route.ComponentProps) {
  const session = useAppSelector((s) => s.session);
  // Only used for the final scores and shape marks; the report still shows if the match is gone.
  const { data: match } = useGetMatchQuery(params.code);
  // Reads the cached report; MatchReport below does the fetching and polling.
  const { data: reportView } = reportApi.endpoints.getMatchReport.useQueryState(params.code);
  const mcp = reportView?.report?.mcp;

  if (session.playerId === null || session.code !== params.code) {
    return <Navigate to={`/?code=${params.code}`} replace />;
  }
  if (match && match.status !== "FINISHED") {
    return <Navigate to={`/room/${params.code}/match`} replace />;
  }

  return (
    <Shell>
      <header className="grid grid-cols-3 items-center">
        <span className="justify-self-start border-2 border-main px-2 py-1 font-pixel text-sm">{params.code}</span>
        <h1 className="m-0 justify-self-center bg-main px-2 font-pixel text-3xl font-bold leading-none text-bg">
          FINAL
        </h1>
        <span />
      </header>

      {match && <Scoreboard seats={match.seats} me={session.playerId} />}

      <MatchReport roomCode={params.code} myPlayerId={session.playerId} seats={match?.seats} />

      {mcp && <McpAccess mcp={mcp} />}

      <div className="flex flex-col gap-2 lg:flex-row">
        <Link
          to={`/room/${params.code}`}
          className="flex h-12 flex-1 items-center justify-center gap-2 bg-main font-pixel text-sm text-bg pixel-shadow
                     active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          <span aria-hidden="true">◀</span> BACK TO THE LOBBY
        </Link>
        <Link
          to="/"
          className="flex h-12 flex-1 items-center justify-center border-2 border-main font-pixel text-sm"
        >
          HOME
        </Link>
      </div>
    </Shell>
  );
}
