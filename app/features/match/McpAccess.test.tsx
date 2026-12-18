import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { McpAccess } from "./McpAccess";

const mcp = { url: "https://coach.example/mcp", token: "secret-token", expiresAt: "2030-06-15T12:00:00Z" };
const command =
  'claude mcp add --transport http desperado https://coach.example/mcp --header "Authorization: Bearer secret-token"';

describe("McpAccess", () => {
  it("explains the access and when it expires", () => {
    render(<McpAccess mcp={mcp} />);
    expect(screen.getByRole("region", { name: "ASK AN AI ABOUT THIS MATCH" })).toBeInTheDocument();
    expect(screen.getByText(/Read-only, expires .*2030/)).toBeInTheDocument();
    expect(screen.getByLabelText("URL")).toHaveValue(mcp.url);
    expect(screen.getByLabelText("URL")).toHaveAttribute("readonly");
  });

  it("masks the token everywhere until SHOW is pressed", async () => {
    const user = userEvent.setup();
    const { container } = render(<McpAccess mcp={mcp} />);
    const token = screen.getByLabelText("TOKEN");
    expect(token).toHaveAttribute("type", "password");
    expect(token).toHaveAttribute("readonly");
    expect(container).not.toHaveTextContent(mcp.token);

    await user.click(screen.getByRole("button", { name: "Show token" }));
    expect(token).toHaveAttribute("type", "text");
    expect(screen.getByText(command)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hide token" }));
    expect(token).toHaveAttribute("type", "password");
    expect(container).not.toHaveTextContent(mcp.token);
  });

  it("copies the URL, and the real token while it is masked", async () => {
    const user = userEvent.setup();
    render(<McpAccess mcp={mcp} />);

    await user.click(screen.getByRole("button", { name: "Copy URL" }));
    expect(await navigator.clipboard.readText()).toBe(mcp.url);
    expect(screen.getByRole("button", { name: "Copy URL" })).toHaveTextContent("COPIED!");

    await user.click(screen.getByRole("button", { name: "Copy token" }));
    expect(await navigator.clipboard.readText()).toBe(mcp.token);
  });

  it("keeps the instructions collapsed, and copies the full command once opened", async () => {
    const user = userEvent.setup();
    const { container } = render(<McpAccess mcp={mcp} />);
    expect(container.querySelector("details")).not.toHaveAttribute("open");

    container.querySelector("details")!.open = true;
    await user.click(screen.getByRole("button", { name: "Copy command" }));
    expect(await navigator.clipboard.readText()).toBe(command);
  });

  it("says so when copying fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(<McpAccess mcp={mcp} />);
    await user.click(screen.getByRole("button", { name: "Copy URL" }));
    expect(await screen.findByText(/COULDN'T COPY/)).toBeInTheDocument();
  });
});
