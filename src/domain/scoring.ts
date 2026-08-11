import type { SubScores } from "./types";

/**
 * Fixed rubric weights. deliveryRisk is stored risk-side (higher = riskier);
 * scoring applies its weight to the complement (100 - deliveryRisk).
 */
export const WEIGHTS: Record<keyof SubScores, number> = {
  additionality: 0.3,
  durability: 0.25,
  mrv: 0.2,
  deliveryRisk: 0.15,
  coBenefits: 0.1,
};

export type QualityBand = "strong" | "moderate" | "weak";

export function qualityBand(quality: number): QualityBand {
  if (quality >= 75) return "strong";
  if (quality >= 55) return "moderate";
  return "weak";
}

export function overallQuality(sub: SubScores): number {
  return Math.round(
    WEIGHTS.additionality * sub.additionality +
      WEIGHTS.durability * sub.durability +
      WEIGHTS.mrv * sub.mrv +
      WEIGHTS.deliveryRisk * (100 - sub.deliveryRisk) +
      WEIGHTS.coBenefits * sub.coBenefits,
  );
}

export interface Driver {
  dimension: keyof SubScores;
  score: number; // normalized: deliveryRisk reported as its complement
  kind: "strength" | "risk";
  text: string;
}

const STRENGTH_THRESHOLD = 80;
const RISK_THRESHOLD = 50;

const DRIVER_TEXTS: Record<
  keyof SubScores,
  { strength: string; risk: string }
> = {
  additionality: {
    strength:
      "High additionality: reductions would be unlikely without credit revenue.",
    risk: "Low additionality: the project may have gone ahead without credit revenue.",
  },
  durability: {
    strength:
      "Durable storage: carbon is expected to stay locked away for the long term.",
    risk: "Short-lived storage: high risk of carbon returning to the atmosphere.",
  },
  mrv: {
    strength:
      "Rigorous MRV: monitoring and verification are independent and precise.",
    risk: "Thin MRV: monitoring and verification leave room for error.",
  },
  coBenefits: {
    strength: "Strong co-benefits for local communities and ecosystems.",
    risk: "Few co-benefits beyond the carbon itself.",
  },
  deliveryRisk: {
    strength:
      "Reliable delivery: credits are very likely to be issued as planned.",
    risk: "High delivery risk: issuance may fall well short of plan.",
  },
};

const DIMENSIONS = Object.keys(DRIVER_TEXTS) as (keyof SubScores)[];

/** Normalized score: deliveryRisk is stored risk-side, so use its complement. */
function normalizedScore(sub: SubScores, dimension: keyof SubScores): number {
  const raw = sub[dimension];
  return dimension === "deliveryRisk" ? 100 - raw : raw;
}

/**
 * Deterministic plain-language explanations for the strongest and weakest
 * sub-scores. Strengths first (highest score first), then risks (lowest
 * score first, so the most severe risk leads).
 */
export function drivers(sub: SubScores): Driver[] {
  const result: Driver[] = [];
  for (const dimension of DIMENSIONS) {
    const score = normalizedScore(sub, dimension);
    if (score >= STRENGTH_THRESHOLD) {
      result.push({
        dimension,
        score,
        kind: "strength",
        text: DRIVER_TEXTS[dimension].strength,
      });
    } else if (score <= RISK_THRESHOLD) {
      result.push({
        dimension,
        score,
        kind: "risk",
        text: DRIVER_TEXTS[dimension].risk,
      });
    }
  }
  return result.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "strength" ? -1 : 1;
    return a.kind === "strength" ? b.score - a.score : a.score - b.score;
  });
}
