"use client";

import type { Aggregates } from "../../domain";
import { qualityBand } from "../../domain";
import { QualityBadge } from "../QualityBadge";
import {
  PATHWAY_LABELS,
  formatEuroCents,
  formatPercent,
  formatTonnes,
} from "../format";

function Stat({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-foreground/60">{label}</dt>
      <dd className="font-mono text-sm font-semibold tabular-nums">
        {children}
      </dd>
    </div>
  );
}

/** Live headline numbers for the draft, recomputed locally on every edit. */
export function AggregateHeader({ aggregates }: { aggregates: Aggregates }) {
  const removalShare = aggregates.pathwayShares.removal ?? 0;
  const avoidanceShare = aggregates.pathwayShares.avoidance ?? 0;

  return (
    <dl className="flex flex-wrap items-start gap-x-8 gap-y-3 rounded-sm border border-foreground/15 px-4 py-3">
      <Stat label="Total tonnes">{formatTonnes(aggregates.totalTonnes)}</Stat>
      <Stat label="Total cost">
        {formatEuroCents(aggregates.totalCostCents)}
      </Stat>
      <Stat label="Blended price">
        {aggregates.blendedPriceCentsPerTonne !== null
          ? `${formatEuroCents(aggregates.blendedPriceCentsPerTonne)}/t`
          : "—"}
      </Stat>
      <Stat label="Weighted quality">
        {aggregates.weightedQuality !== null ? (
          <QualityBadge
            quality={aggregates.weightedQuality}
            band={qualityBand(aggregates.weightedQuality)}
          />
        ) : (
          "—"
        )}
      </Stat>
      <Stat label="Vintages">
        {aggregates.vintageRange !== null
          ? aggregates.vintageRange.min === aggregates.vintageRange.max
            ? String(aggregates.vintageRange.min)
            : `${aggregates.vintageRange.min}–${aggregates.vintageRange.max}`
          : "—"}
      </Stat>
      <div className="flex min-w-48 flex-1 flex-col gap-0.5">
        <dt className="text-xs text-foreground/60">Pathway split</dt>
        <dd>
          {aggregates.removalShare !== null ? (
            <>
              <div
                aria-hidden
                className="flex h-2 overflow-hidden rounded-xs bg-foreground/15"
              >
                {/* bar widths are computed geometry; the text line below
                    carries the numbers so color is never the only signal */}
                <div
                  className="bg-foreground/70"
                  style={{ width: formatPercent(removalShare) }}
                />
              </div>
              <p className="mt-1 text-xs text-foreground/70">
                {PATHWAY_LABELS.removal} {formatPercent(removalShare)} ·{" "}
                {PATHWAY_LABELS.avoidance} {formatPercent(avoidanceShare)}
              </p>
            </>
          ) : (
            <span className="font-mono text-sm font-semibold">—</span>
          )}
        </dd>
      </div>
    </dl>
  );
}
