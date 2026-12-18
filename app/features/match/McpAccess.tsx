import { useId, useState } from "react";
import { useCopy } from "~/lib/useCopy";
import type { McpAccess as Access } from "~/types/report";

const MASK = "••••••••";

const buttonClass = `flex h-10 shrink-0 items-center justify-center gap-2 border-2 border-main px-3 font-pixel text-xs
  pixel-shadow-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`;

function connectCommand(url: string, token: string) {
  return `claude mcp add --transport http desperado ${url} --header "Authorization: Bearer ${token}"`;
}

// Lets the player point their own AI client at this match through the coach's read-only MCP server.
export function McpAccess({ mcp }: { mcp: Access }) {
  const [showToken, setShowToken] = useState(false);
  const headingId = useId();
  const expires = new Date(mcp.expiresAt).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 border-2 border-main bg-card p-4 pixel-shadow"
    >
      <h2 id={headingId} className="m-0 font-pixel text-xs text-secondary">
        ASK AN AI ABOUT THIS MATCH
      </h2>
      <p className="m-0 font-mono text-sm">
        Connect any MCP client, e.g. Claude, to this match. Read-only, expires {expires}.
      </p>

      <CopyField label="URL" value={mcp.url} />
      <CopyField label="TOKEN" value={mcp.token} masked={!showToken}>
        <button
          type="button"
          onClick={() => setShowToken((shown) => !shown)}
          aria-label={showToken ? "Hide token" : "Show token"}
          className={buttonClass}
        >
          {showToken ? "HIDE" : "SHOW"}
        </button>
      </CopyField>

      <details>
        <summary className="cursor-pointer font-pixel text-xs">How to connect</summary>
        <div className="mt-3 flex flex-col gap-2">
          <p className="m-0 font-mono text-sm">For Claude Code, run this in a terminal:</p>
          <code className="block break-all border-2 border-dashed border-main bg-bg p-2 font-mono text-xs">
            {connectCommand(mcp.url, showToken ? mcp.token : MASK)}
          </code>
          <CopyButton label="command" value={connectCommand(mcp.url, mcp.token)} />
        </div>
      </details>
    </section>
  );
}

interface CopyFieldProps {
  label: string;
  value: string;
  masked?: boolean;
  children?: React.ReactNode;
}

function CopyField({ label, value, masked = false, children }: CopyFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-pixel text-[11px] text-secondary">
        {label}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          readOnly
          type={masked ? "password" : "text"}
          autoComplete="off"
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          className="h-10 min-w-40 flex-1 border-2 border-main bg-bg px-2 font-mono text-xs text-main"
        />
        {children}
        <CopyButton label={label === "URL" ? label : label.toLowerCase()} value={value} />
      </div>
    </div>
  );
}

function CopyButton({ label, value }: { label: string; value: string }) {
  const { status, copy } = useCopy(value);
  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className={`${buttonClass} ${status === "copied" ? "bg-main text-bg" : "text-main"}`}
      >
        <span aria-hidden="true">{status === "copied" ? "✓" : "⧉"}</span>
        {status === "copied" ? "COPIED!" : "COPY"}
      </button>
      {status === "failed" && (
        <p className="m-0 w-full font-pixel text-[11px] text-secondary">
          ! COULDN'T COPY. {label === "URL" ? "" : "SHOW THE TOKEN, THEN "}SELECT THE TEXT AND COPY IT YOURSELF.
        </p>
      )}
      <span aria-live="polite" className="sr-only">
        {status === "copied" ? `Copied ${label} to clipboard` : status === "failed" ? "Copy failed" : ""}
      </span>
    </>
  );
}
