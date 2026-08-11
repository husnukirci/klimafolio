import type { QualityBand } from "../domain";

const BAND_STYLES: Record<QualityBand, string> = {
  strong: "bg-q-strong/10 text-q-strong",
  moderate: "bg-q-moderate/10 text-q-moderate",
  weak: "bg-q-weak/10 text-q-weak",
};

/**
 * Quality badge: band color plus the score number plus the band word, so
 * color is never the only signal.
 */
export function QualityBadge({
  quality,
  band,
}: {
  quality: number;
  band: QualityBand;
}) {
  return (
    <span
      className={`inline-flex items-baseline gap-1.5 rounded-sm px-1.5 py-0.5 ${BAND_STYLES[band]}`}
    >
      <span className="font-mono text-sm font-semibold tabular-nums">
        {quality}
      </span>
      <span className="text-[10px] font-medium tracking-wide uppercase">
        {band}
      </span>
    </span>
  );
}
