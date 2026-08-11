import type { SubScores } from "../domain";
import { SUBSCORE_LABELS } from "./format";

const ORDER: (keyof SubScores)[] = [
  "additionality",
  "durability",
  "mrv",
  "coBenefits",
  "deliveryRisk",
];

/**
 * One labeled bar per sub-score dimension. deliveryRisk is stored risk-side;
 * it is displayed as "Delivery confidence" with the complement so a longer
 * bar is always better. Every bar carries its number — the bar length is
 * never the only signal.
 */
export function SubScoreBars({ sub }: { sub: SubScores }) {
  return (
    <dl className="flex flex-col gap-3">
      {ORDER.map((dimension) => {
        const value =
          dimension === "deliveryRisk"
            ? 100 - sub.deliveryRisk
            : sub[dimension];
        return (
          <div key={dimension}>
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <dt className="text-foreground/70">
                {SUBSCORE_LABELS[dimension]}
              </dt>
              <dd className="font-mono font-medium tabular-nums">{value}</dd>
            </div>
            <div className="mt-1 h-2 rounded-full bg-foreground/10">
              <div
                className="h-full rounded-full bg-foreground/60"
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        );
      })}
    </dl>
  );
}
