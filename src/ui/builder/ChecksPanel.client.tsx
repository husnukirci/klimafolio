"use client";

import type { Check, CheckStatus } from "../../domain";

// Distinct glyph per status so color is never the only signal; the message
// text also states the condition in words.
const STATUS_GLYPHS: Record<CheckStatus, { glyph: string; className: string }> =
  {
    pass: { glyph: "✓", className: "text-ok" },
    warn: { glyph: "!", className: "text-warn" },
    fail: { glyph: "✕", className: "text-fail" },
  };

/** Target check results: one row per check with status, label, and message. */
export function ChecksPanel({ checks }: { checks: Check[] }) {
  if (checks.length === 0) {
    return (
      <p className="rounded-sm border border-foreground/15 py-6 text-center text-sm text-foreground/60">
        Checks appear once the draft has allocations.
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-foreground/10 rounded-sm border border-foreground/15">
      {checks.map((check) => {
        const { glyph, className } = STATUS_GLYPHS[check.status];
        return (
          <li key={check.id} className="flex items-baseline gap-3 px-3 py-2">
            <span
              aria-hidden
              className={`w-4 text-center font-mono text-sm font-bold ${className}`}
            >
              {glyph}
            </span>
            <span className="sr-only">{check.status}:</span>
            <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
              <p className="shrink-0 text-sm font-medium">{check.label}</p>
              <p className="text-sm text-foreground/70">{check.message}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
