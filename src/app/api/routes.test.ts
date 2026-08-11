// @vitest-environment node
// Pragmatic handler tests (happy path + one error case per endpoint) against
// the seeded local Postgres; handlers are imported and invoked directly.
import { inArray } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { getDb, getPool } from "@/db/client";
import { portfolios } from "@/db/schema";
import {
  GET as getPortfolioRoute,
  PUT as putPortfolioRoute,
} from "./portfolios/[slug]/route";
import { POST as postPortfolios } from "./portfolios/route";
import { GET as getProjectRoute } from "./projects/[id]/route";
import { GET as getProjects } from "./projects/route";

const createdSlugs: string[] = [];

afterAll(async () => {
  if (createdSlugs.length > 0) {
    await getDb()
      .delete(portfolios)
      .where(inArray(portfolios.slug, createdSlugs));
  }
  await getPool().end();
});

const validBody = {
  name: "Handler test portfolio",
  target: { budgetCents: 1_000_000 },
  allocations: [{ projectId: "prj-001", tonnes: 10 }],
};

function jsonRequest(method: string, body: unknown): Request {
  return new Request("http://localhost/api/portfolios", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("GET /api/projects", () => {
  it("returns a scored, filtered list", async () => {
    const response = await getProjects(
      new Request("http://localhost/api/projects?pathway=removal&sort=quality"),
    );
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.total).toBeGreaterThan(0);
    for (const item of data.items) {
      expect(item.pathway).toBe("removal");
      expect(typeof item.quality).toBe("number");
    }
  });

  it("rejects invalid params with zod issues", async () => {
    const response = await getProjects(
      new Request("http://localhost/api/projects?sort=banana"),
    );
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("invalid request");
    expect(data.issues.length).toBeGreaterThan(0);
  });
});

describe("GET /api/projects/:id", () => {
  it("returns the project with drivers", async () => {
    const response = await getProjectRoute(
      new Request("http://localhost/api/projects/prj-001"),
      {
        params: Promise.resolve({ id: "prj-001" }),
      },
    );
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.id).toBe("prj-001");
    expect(Array.isArray(data.drivers)).toBe(true);
  });

  it("404s on an unknown id", async () => {
    const response = await getProjectRoute(
      new Request("http://localhost/api/projects/prj-999"),
      {
        params: Promise.resolve({ id: "prj-999" }),
      },
    );
    expect(response.status).toBe(404);
  });
});

describe("POST /api/portfolios", () => {
  it("creates a portfolio and returns its slug", async () => {
    const response = await postPortfolios(jsonRequest("POST", validBody));
    expect(response.status).toBe(201);
    const data = await response.json();
    expect(data.slug).toMatch(/^[0-9a-z]{12}$/);
    createdSlugs.push(data.slug);
  });

  it("rejects an unknown projectId with 400, not a bare 500", async () => {
    const response = await postPortfolios(
      jsonRequest("POST", {
        ...validBody,
        allocations: [{ projectId: "prj-999", tonnes: 10 }],
      }),
    );
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("unknown projectId: prj-999");
  });

  it("rejects empty allocations with 400", async () => {
    const response = await postPortfolios(
      jsonRequest("POST", { ...validBody, allocations: [] }),
    );
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.issues.length).toBeGreaterThan(0);
  });
});

describe("GET and PUT /api/portfolios/:slug", () => {
  it("round-trips a portfolio through the API", async () => {
    const created = await (
      await postPortfolios(jsonRequest("POST", validBody))
    ).json();
    createdSlugs.push(created.slug);
    const params = { params: Promise.resolve({ slug: created.slug }) };

    const getResponse = await getPortfolioRoute(
      new Request(`http://localhost/api/portfolios/${created.slug}`),
      params,
    );
    expect(getResponse.status).toBe(200);
    const portfolio = await getResponse.json();
    expect(portfolio.name).toBe(validBody.name);
    expect(portfolio.projects).toHaveLength(1);

    const putResponse = await putPortfolioRoute(
      jsonRequest("PUT", { ...validBody, name: "Renamed via API" }),
      params,
    );
    expect(putResponse.status).toBe(200);
  });

  it("rejects an invalid PUT body with 400", async () => {
    const response = await putPortfolioRoute(
      jsonRequest("PUT", {
        ...validBody,
        allocations: [{ projectId: "prj-001", tonnes: 0 }],
      }),
      { params: Promise.resolve({ slug: "nosuchslug00" }) },
    );
    expect(response.status).toBe(400);
  });

  it("404s on an unknown slug", async () => {
    const getResponse = await getPortfolioRoute(
      new Request("http://localhost/api/portfolios/nosuchslug00"),
      { params: Promise.resolve({ slug: "nosuchslug00" }) },
    );
    expect(getResponse.status).toBe(404);
    const putResponse = await putPortfolioRoute(jsonRequest("PUT", validBody), {
      params: Promise.resolve({ slug: "nosuchslug00" }),
    });
    expect(putResponse.status).toBe(404);
  });
});
