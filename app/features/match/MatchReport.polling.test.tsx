import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { api } from "~/lib/api";
import { MatchReport } from "./MatchReport";
import sample from "./sampleReport.json";

function storeWithApi() {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: (gDM) => gDM().concat(api.middleware),
  });
}

function respond(...bodies: { status: number; body?: unknown }[]) {
  const fetchMock = vi.fn();
  bodies.forEach(({ status, body }) =>
    fetchMock.mockResolvedValueOnce(new Response(body ? JSON.stringify(body) : null, {
      status, headers: { "Content-Type": "application/json" },
    })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

it("keeps asking through a 404 and PENDING, then stops once the report is ready", async () => {
  const fetchMock = respond(
    { status: 404, body: { message: "No report for this room" } },
    { status: 200, body: { matchId: "m", status: "PENDING", report: null } },
    { status: 200, body: sample },
  );
  render(<Provider store={storeWithApi()}><MatchReport roomCode="HSGG" myPlayerId={2} /></Provider>);

  expect(await screen.findByText(/analysing every move/i)).toBeInTheDocument();
  expect(await screen.findByText(/Bob runs the table/, {}, { timeout: 7000 })).toBeInTheDocument();
  expect(String(fetchMock.mock.calls[0][0].url ?? fetchMock.mock.calls[0][0])).toContain("/api/matches/HSGG/report");

  await new Promise((r) => setTimeout(r, 2500));
  expect(fetchMock).toHaveBeenCalledTimes(3);
}, 12000);
