import { describe, expect, it } from "vitest";

import type { SubScores } from "./types";
import { drivers, overallQuality, qualityBand, WEIGHTS } from "./scoring";

describe("WEIGHTS", () => {
  it("sums to 1", () => {
    const total = Object.values(WEIGHTS).reduce((sum, w) => sum + w, 0);
    expect(total).toBeCloseTo(1, 10);
  });

  it("matches the fixed rubric", () => {
    expect(WEIGHTS).toEqual({
      additionality: 0.3,
      durability: 0.25,
      mrv: 0.2,
      deliveryRisk: 0.15,
      coBenefits: 0.1,
    });
  });
});

describe("overallQuality", () => {
  it("computes the weighted sum for a hand-computed fixture", () => {
    // 0.30*80 + 0.25*70 + 0.20*60 + 0.15*(100-40) + 0.10*50
    // = 24 + 17.5 + 12 + 9 + 5 = 67.5 -> rounds to 68
    const sub: SubScores = {
      additionality: 80,
      durability: 70,
      mrv: 60,
      coBenefits: 50,
      deliveryRisk: 40,
    };
    expect(overallQuality(sub)).toBe(68);
  });

  it("scores deliveryRisk on its complement: high risk drags quality down", () => {
    const base = { additionality: 70, durability: 70, mrv: 70, coBenefits: 70 };
    // risk 90: 21 + 17.5 + 14 + 0.15*10 + 7 = 61
    expect(overallQuality({ ...base, deliveryRisk: 90 })).toBe(61);
    // risk 10: 21 + 17.5 + 14 + 0.15*90 + 7 = 73
    expect(overallQuality({ ...base, deliveryRisk: 10 })).toBe(73);
  });
});

describe("qualityBand", () => {
  it("maps boundary values to bands", () => {
    expect(qualityBand(75)).toBe("strong");
    expect(qualityBand(74)).toBe("moderate");
    expect(qualityBand(55)).toBe("moderate");
    expect(qualityBand(54)).toBe("weak");
  });
});

describe("drivers", () => {
  it("produces exact texts, strengths first by score, for a fixture", () => {
    const sub: SubScores = {
      additionality: 85,
      durability: 40,
      mrv: 65,
      coBenefits: 90,
      deliveryRisk: 70, // complement 30 -> risk
    };
    expect(drivers(sub)).toEqual([
      {
        dimension: "coBenefits",
        score: 90,
        kind: "strength",
        text: "Strong co-benefits for local communities and ecosystems.",
      },
      {
        dimension: "additionality",
        score: 85,
        kind: "strength",
        text: "High additionality: reductions would be unlikely without credit revenue.",
      },
      {
        dimension: "deliveryRisk",
        score: 30,
        kind: "risk",
        text: "High delivery risk: issuance may fall well short of plan.",
      },
      {
        dimension: "durability",
        score: 40,
        kind: "risk",
        text: "Short-lived storage: high risk of carbon returning to the atmosphere.",
      },
    ]);
  });

  it("evaluates deliveryRisk on its complement", () => {
    const neutral: SubScores = {
      additionality: 65,
      durability: 65,
      mrv: 65,
      coBenefits: 65,
      deliveryRisk: 35, // complement 65 -> no driver
    };
    expect(drivers(neutral)).toEqual([]);

    // raw risk 15 -> complement 85 -> strength
    expect(drivers({ ...neutral, deliveryRisk: 15 })).toEqual([
      {
        dimension: "deliveryRisk",
        score: 85,
        kind: "strength",
        text: "Reliable delivery: credits are very likely to be issued as planned.",
      },
    ]);
  });

  it("can produce both kinds for every dimension", () => {
    const neutral: SubScores = {
      additionality: 65,
      durability: 65,
      mrv: 65,
      coBenefits: 65,
      deliveryRisk: 35,
    };
    const dimensions: (keyof SubScores)[] = [
      "additionality",
      "durability",
      "mrv",
      "coBenefits",
      "deliveryRisk",
    ];
    for (const dimension of dimensions) {
      // deliveryRisk is risk-side: raw 20 normalizes to 80, raw 50 to 50
      const strongRaw = dimension === "deliveryRisk" ? 20 : 80;
      const weakRaw = dimension === "deliveryRisk" ? 50 : 50;

      const strong = drivers({ ...neutral, [dimension]: strongRaw });
      expect(strong).toHaveLength(1);
      expect(strong[0]).toMatchObject({
        dimension,
        kind: "strength",
        score: 80,
      });

      const weak = drivers({ ...neutral, [dimension]: weakRaw });
      expect(weak).toHaveLength(1);
      expect(weak[0]).toMatchObject({ dimension, kind: "risk", score: 50 });
    }
  });
});
