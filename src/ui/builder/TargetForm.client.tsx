"use client";

import { useDraftStore } from "../../state/draftStore";

const inputClass =
  "h-8 rounded-sm border border-foreground/25 bg-background px-2 text-sm focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none";
const labelClass = "flex flex-col gap-1 text-xs text-foreground/70";

function intOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

/**
 * Edits the draft's target profile. Money enters in whole euros and is
 * stored as cents; removal share enters as a percentage and is stored as a
 * 0–1 fraction — both conversions happen here at the presentation edge.
 */
export function TargetForm() {
  const target = useDraftStore((state) => state.target);
  const setTarget = useDraftStore((state) => state.setTarget);

  return (
    <form
      aria-label="Target profile"
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => e.preventDefault()}
    >
      <label className={labelClass}>
        Budget €
        <input
          type="number"
          min={0}
          placeholder="None"
          value={target.budgetCents !== null ? target.budgetCents / 100 : ""}
          className={`${inputClass} w-28`}
          onChange={(e) => {
            const euros = Number(e.currentTarget.value);
            setTarget({
              budgetCents:
                e.currentTarget.value.trim() === "" ||
                !Number.isFinite(euros) ||
                euros < 0
                  ? null
                  : Math.round(euros * 100),
            });
          }}
        />
      </label>

      <label className={labelClass}>
        Min removal %
        <input
          type="number"
          min={0}
          max={100}
          placeholder="None"
          value={
            target.minRemovalShare !== null
              ? Math.round(target.minRemovalShare * 100)
              : ""
          }
          className={`${inputClass} w-24`}
          onChange={(e) => {
            const pct = intOrNull(e.currentTarget.value);
            setTarget({
              minRemovalShare:
                pct === null ? null : Math.min(100, Math.max(0, pct)) / 100,
            });
          }}
        />
      </label>

      <fieldset className="flex items-end gap-1.5">
        <legend className="mb-1 text-xs text-foreground/70">
          Vintage window
        </legend>
        <label className={labelClass}>
          <span className="sr-only">Vintage from</span>
          <input
            type="number"
            min={1990}
            max={2100}
            placeholder="From"
            value={target.vintageMin ?? ""}
            className={`${inputClass} w-20`}
            onChange={(e) =>
              setTarget({ vintageMin: intOrNull(e.currentTarget.value) })
            }
          />
        </label>
        <span aria-hidden className="pb-1.5 text-foreground/40">
          –
        </span>
        <label className={labelClass}>
          <span className="sr-only">Vintage to</span>
          <input
            type="number"
            min={1990}
            max={2100}
            placeholder="To"
            value={target.vintageMax ?? ""}
            className={`${inputClass} w-20`}
            onChange={(e) =>
              setTarget({ vintageMax: intOrNull(e.currentTarget.value) })
            }
          />
        </label>
      </fieldset>

      <label className={labelClass}>
        Quality floor
        <input
          type="number"
          min={0}
          max={100}
          placeholder="None"
          value={target.qualityFloor ?? ""}
          className={`${inputClass} w-20`}
          onChange={(e) =>
            setTarget({ qualityFloor: intOrNull(e.currentTarget.value) })
          }
        />
      </label>
    </form>
  );
}
