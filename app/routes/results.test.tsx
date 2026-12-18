import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router";
import sample from "~/features/match/sampleReport.json";
import sessionReducer from "~/features/session/sessionSlice";
import { api } from "~/lib/api";
import ResultsPage from "./results";

// The page only reads params; the router supplies the other route props.
const Page = ResultsPage as unknown as ComponentType<{ params: { code: string } }>;
const mcp = { url: "https://coach.example/mcp", token: "secret-token", expiresAt: "2030-06-15T12:00:00Z" };

function renderResults(report: object) {
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    return url.endsWith("/report") ? json(200, { ...sample, report }) : json(404, { message: "Match is gone" });
  }));
  const store = configureStore({
    reducer: { session: sessionReducer, [api.reducerPath]: api.reducer },
    middleware: (gDM) => gDM().concat(api.middleware),
    preloadedState: { session: { code: "HSGG", playerId: 1, nickname: "Alice" } },
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Page params={{ code: "HSGG" }} />
      </MemoryRouter>
    </Provider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("ResultsPage MCP section", () => {
  it("is hidden when the report has no mcp", async () => {
    renderResults(sample.report);
    expect(await screen.findByText(sample.report.commentary.headline)).toBeInTheDocument();
    expect(screen.queryByText("ASK AN AI ABOUT THIS MATCH")).not.toBeInTheDocument();
  });

  it("sits below the report and above the buttons when the report has mcp", async () => {
    renderResults({ ...sample.report, mcp });
    const section = await screen.findByRole("region", { name: "ASK AN AI ABOUT THIS MATCH" });
    const report = screen.getByRole("region", { name: "results" });
    const lobbyLink = screen.getByRole("link", { name: /BACK TO THE LOBBY/ });
    expect(report.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(section.compareDocumentPosition(lobbyLink)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
