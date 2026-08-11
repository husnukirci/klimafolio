"use client";

import { useDraftInsights } from "../../hooks/useDraftInsights";
import { formatEuroCents, formatTonnes } from "../format";
import { AggregateHeader } from "./AggregateHeader.client";
import { AllocationRows } from "./AllocationRows.client";
import { ChecksPanel } from "./ChecksPanel.client";
import { Picker } from "./Picker.client";
import { TargetForm } from "./TargetForm.client";

/**
 * The builder island: picker on the left, draft + insights on the right.
 * Every edit recomputes aggregates and checks synchronously through the
 * domain module — no network involved.
 */
export function Builder() {
  const { aggregates, checks } = useDraftInsights();
  const failing = checks.filter((check) => check.status === "fail").length;

  const summary =
    aggregates.totalTonnes === 0
      ? "Portfolio is empty."
      : `Portfolio: ${formatTonnes(aggregates.totalTonnes)}, ${formatEuroCents(
          aggregates.totalCostCents,
        )}, quality ${aggregates.weightedQuality ?? "unknown"}, ${failing} ${
          failing === 1 ? "check" : "checks"
        } failing.`;

  return (
    <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
      <output aria-live="polite" className="sr-only">
        {summary}
      </output>

      <Picker />

      <div className="flex flex-col gap-5">
        <AggregateHeader aggregates={aggregates} />

        <section aria-label="Allocations" className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">Allocations</h2>
          <AllocationRows />
        </section>

        <section aria-label="Target" className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">Target</h2>
          <TargetForm />
        </section>

        <section aria-label="Checks" className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">Checks</h2>
          <ChecksPanel checks={checks} />
        </section>
      </div>
    </div>
  );
}
