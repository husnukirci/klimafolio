import { describe, expect, it } from "vitest";

import * as domain from "./index";

describe("public surface", () => {
  it("re-exports the domain API", () => {
    expect(domain.WEIGHTS).toBeDefined();
    expect(typeof domain.overallQuality).toBe("function");
    expect(typeof domain.qualityBand).toBe("function");
    expect(typeof domain.drivers).toBe("function");
    expect(typeof domain.portfolioAggregates).toBe("function");
    expect(typeof domain.evaluatePortfolio).toBe("function");
    expect(domain.DomainError).toBeDefined();
  });
});
