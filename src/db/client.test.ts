// @vitest-environment node
// Regression for the first Vercel deploy: `next build` imports every route
// module (and so this client) with no DATABASE_URL — import must stay free
// of side effects, and the missing-env error must wait until first use.
import { afterEach, describe, expect, it, vi } from "vitest";

describe("db client without DATABASE_URL", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("imports cleanly and only getDb() throws", async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.resetModules();
    const client = await import("./client");
    expect(() => client.getDb()).toThrow("DATABASE_URL is not set");
    expect(() => client.getPool()).toThrow("DATABASE_URL is not set");
  });
});
