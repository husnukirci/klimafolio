import type { Method, Pathway, SubScores } from "../domain";

// Money is integer cents everywhere else; EUR formatting happens only here,
// at the presentation edge.
const euro = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "EUR",
});

export function formatEuroCents(cents: number): string {
  return euro.format(cents / 100);
}

const integer = new Intl.NumberFormat("en");

export function formatTonnes(tonnes: number): string {
  return `${integer.format(tonnes)} t`;
}

const percent = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 0,
});

/** Formats a 0–1 fraction as a whole percentage, e.g. 0.25 -> "25%". */
export function formatPercent(fraction: number): string {
  return percent.format(fraction);
}

export const METHOD_LABELS: Record<Method, string> = {
  biochar: "Biochar",
  dac: "Direct air capture",
  reforestation: "Reforestation",
  cookstoves: "Cookstoves",
  soil_carbon: "Soil carbon",
  enhanced_weathering: "Enhanced weathering",
};

export const PATHWAY_LABELS: Record<Pathway, string> = {
  removal: "Removal",
  avoidance: "Avoidance",
};

/**
 * Display labels for sub-score dimensions. deliveryRisk is stored risk-side
 * (higher = riskier); the UI shows its complement as "Delivery confidence"
 * so that on every bar a higher number is better.
 */
export const SUBSCORE_LABELS: Record<keyof SubScores, string> = {
  additionality: "Additionality",
  durability: "Durability",
  mrv: "MRV rigor",
  coBenefits: "Co-benefits",
  deliveryRisk: "Delivery confidence",
};
