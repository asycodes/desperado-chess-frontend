import { render, screen, within } from "@testing-library/react";
import type { ReportView } from "~/types/report";
import { MatchReportView, statsLine } from "./MatchReport";
import sample from "./sampleReport.json";
import { PLAYER_MARKS } from "~/types";

//sampled from samplereport
const ready = sample as ReportView;

describe("MatchReportView", () => {
  it("shows a waiting message until the report is ready", () => {
    render(<MatchReportView view={{ matchId: "m", status: "PENDING", report: null }} />);
    expect(screen.getByText(/analysing every move/i)).toBeInTheDocument();
  });

  it("shows a waiting message before the first response arrives", () => {
    render(<MatchReportView view={undefined} />);
    expect(screen.getByText(/analysing every move/i)).toBeInTheDocument();
  });

  it("says so when the analysis failed", () => {
    render(<MatchReportView view={{ matchId: "m", status: "FAILED", report: null }} />);
    expect(screen.getByText(/couldn.t analyse/i)).toBeInTheDocument();
  });

  it("shows the headline and players in finishing order", () => {
    render(<MatchReportView view={ready} />);
    expect(screen.getByText(ready.report!.commentary.headline)).toBeInTheDocument();
    const cards = screen.getAllByRole("listitem").filter((li) => li.parentElement?.tagName === "OL");
    expect(cards.map((c) => c.textContent)).toEqual([
      expect.stringMatching(/^#1.*Bob/),
      expect.stringMatching(/^#2.*Alice/),
    ]);
  });

  it("puts each award and comment on the right player's card", () => {
    render(<MatchReportView view={ready} />);
    const alice = screen.getByText("Alice").closest("li")!;
    expect(within(alice).getByText(/BLUNDER MACHINE/)).toBeInTheDocument();
    expect(within(alice).queryByText(/TOP SCORER/)).not.toBeInTheDocument();
    expect(within(alice).getByText(/Generous with the pieces/)).toBeInTheDocument();

    const bob = screen.getByText("Bob").closest("li")!;
    expect(within(bob).getByText(/TOP SCORER/)).toBeInTheDocument();
  });

  it("marks your own card", () => {
    render(<MatchReportView view={ready} myPlayerId={1} />);
    expect(screen.getByText(/Alice \(you\)/)).toBeInTheDocument();
    expect(screen.queryByText(/Bob \(you\)/)).not.toBeInTheDocument();
  });

  it("shows each player's shape mark when seats are given", () => {
    const seats = [
      { playerId: 1, name: "Alice", position: 1, score: 1, bot: false, leader: false },
      { playerId: 2, name: "Bob", position: 2, score: 16, bot: false, leader: true },
    ];
    render(<MatchReportView view={ready} seats={seats} />);
    const bobCard = screen.getByText("Bob").closest("li")!;
    expect(within(bobCard).getByText(PLAYER_MARKS[2])).toBeInTheDocument();
  });

  it("explains each award on hover", () => {
    render(<MatchReportView view={ready} />);
    const award = ready.report!.awards[0];
    expect(screen.getByTitle(award.reason)).toBeInTheDocument();
  });
});

describe("report footer", () => {
  const v3 = ready.report!;
  const TEMPLATE_FOOTER = "9 MOVES CHECKED WITH STOCKFISH IN 0.1S";

  // A version 4 report whose quips have the given sources, in order.
  function v4(...sources: string[]): ReportView {
    const quips = v3.commentary.quips.map((q, i) => ({ ...q, source: sources[i] }));
    const commentary = sources.includes("llm")
      ? { provider: "some-provider", model: "some-model", toolCalls: 3, llmMs: 1200, retried: false, fallbacks: 1 }
      : { provider: "none", model: null, toolCalls: 0, llmMs: 0, retried: false, fallbacks: 0 };
    return {
      ...ready,
      report: { ...v3, version: 4, commentary: { ...v3.commentary, quips }, meta: { ...v3.meta, commentary } },
    };
  }

  it("credits the AI when any comment came from the LLM", () => {
    render(<MatchReportView view={v4("template", "llm")} />);
    const footer = screen.getByText("9 MOVES CHECKED WITH STOCKFISH · COMMENTS BY AI, FACT-CHECKED");
    expect(footer).toHaveClass("font-pixel", "text-secondary");
  });

  it("keeps the analysis time when every comment is a template", () => {
    render(<MatchReportView view={v4("template", "template")} />);
    expect(screen.getByText(TEMPLATE_FOOTER)).toBeInTheDocument();
    expect(screen.queryByText(/COMMENTS BY AI/)).not.toBeInTheDocument();
  });

  it("still renders a version 3 report, which has no meta.commentary", () => {
    expect(v3.version).toBe(3);
    expect(v3.meta).not.toHaveProperty("commentary");
    render(<MatchReportView view={ready} />);
    expect(screen.getByText(v3.commentary.headline)).toBeInTheDocument();
    expect(screen.getByText(TEMPLATE_FOOTER)).toBeInTheDocument();
  });
});

describe("statsLine", () => {
  const alice = ready.report!.players.find((p) => p.name === "Alice")!;

  it("includes the worst move and the engine's choice", () => {
    expect(statsLine(alice)).toContain(`worst move ${alice.worstMove!.san} (best: ${alice.worstMove!.bestSan})`);
  });

  it("leaves out timeouts and think time when there's nothing to show", () => {
    const quiet = { ...alice, timeouts: 0, medianThinkMs: null, worstMove: null };
    expect(statsLine(quiet)).toBe(`${alice.moves} moves · ${alice.captures} captures · ${alice.blunders} blunders`);
  });
});
