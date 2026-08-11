import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { ProjectWithScore } from "@/server/queries";
import { useDraftStore } from "@/state/draftStore";
import { QueryProvider } from "@/ui/QueryProvider.client";
import BuildPage from "./page";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  useSearchParams: () => nav.searchParams,
}));

const emptyList = { items: [], total: 0, page: 1, pageSize: 24 };

const fetchMock = vi.fn<typeof fetch>(async () => Response.json(emptyList));
vi.stubGlobal("fetch", fetchMock);

/** Routes picker list requests; delegates /api/portfolios/* to `portfolios`. */
function routeFetch(portfolios: (url: string, init?: RequestInit) => Response) {
  fetchMock.mockImplementation(async (input, init) => {
    const url = String(input);
    if (url.startsWith("/api/projects")) return Response.json(emptyList);
    if (url.startsWith("/api/portfolios")) return portfolios(url, init);
    throw new Error(`unexpected fetch: ${url}`);
  });
}

const fixture: ProjectWithScore = {
  id: "prj-t01",
  name: "Fixture Biochar Works",
  pathway: "removal",
  method: "biochar",
  registry: "Testwood Registry",
  country: "Norway",
  vintage: 2025,
  priceCentsPerTonne: 10_000,
  availableTonnes: 500,
  sub: {
    additionality: 80,
    durability: 80,
    mrv: 80,
    coBenefits: 80,
    deliveryRisk: 20,
  },
  quality: 80,
  band: "strong",
  topDriver: "High additionality.",
  description: "A fixture.",
};

const emptyTarget = {
  budgetCents: null,
  minRemovalShare: null,
  vintageMin: null,
  vintageMax: null,
  qualityFloor: null,
};

const savedPortfolio = {
  slug: "abc123xyz",
  name: "Saved mix",
  target: { ...emptyTarget, budgetCents: 9_000_00 },
  allocations: [{ projectId: "prj-t01", tonnes: 25 }],
  projects: [fixture],
};

// no `globals: true` in vitest.config, so RTL's auto-cleanup never registers
afterEach(cleanup);

beforeEach(() => {
  useDraftStore.getState().reset();
  nav.push.mockReset();
  nav.searchParams = new URLSearchParams();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json(emptyList));
});

function renderPage() {
  return render(
    <QueryProvider>
      <BuildPage />
    </QueryProvider>,
  );
}

test("build page renders aggregates and a failing check from a preloaded draft", () => {
  // 10 t × €100/t = €1,000 against a €500 budget: the budget check must fail
  useDraftStore.getState().addProject(fixture);
  useDraftStore.getState().setTonnes(fixture.id, 10);
  useDraftStore.getState().setTarget({ budgetCents: 500_00 });

  renderPage();

  expect(
    screen.getByLabelText("Tonnes for Fixture Biochar Works"),
  ).toBeDefined();
  expect(screen.getByText("10 t")).toBeDefined();
  // total cost stat, per-row cost, and the aria-live summary all carry it
  expect(
    screen.getAllByText("€1,000.00", { exact: false }).length,
  ).toBeGreaterThanOrEqual(2);
  expect(
    screen.getByText("Total cost exceeds the budget by 100%."),
  ).toBeDefined();
});

test("saving a new draft POSTs it and surfaces the share link", async () => {
  routeFetch((url, init) => {
    if (url === "/api/portfolios" && init?.method === "POST")
      return Response.json({ slug: "abc123xyz" }, { status: 201 });
    throw new Error(`unexpected portfolio fetch: ${url}`);
  });
  useDraftStore.getState().addProject(fixture);
  useDraftStore.getState().setTonnes(fixture.id, 10);
  useDraftStore.getState().setName("My mix");

  renderPage();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  const link = await screen.findByRole("link", { name: "/p/abc123xyz" });
  expect(link.getAttribute("href")).toBe("/p/abc123xyz");
  expect(nav.push).toHaveBeenCalledWith("/build?slug=abc123xyz");

  const saveCall = fetchMock.mock.calls.find(
    ([input]) => String(input) === "/api/portfolios",
  );
  expect(saveCall).toBeDefined();
  expect(JSON.parse(String(saveCall?.[1]?.body))).toEqual({
    name: "My mix",
    target: emptyTarget,
    allocations: [{ projectId: "prj-t01", tonnes: 10 }],
  });
});

test("/build?slug=x hydrates the draft from the saved portfolio", async () => {
  nav.searchParams = new URLSearchParams("slug=abc123xyz");
  routeFetch((url) => {
    if (url === "/api/portfolios/abc123xyz")
      return Response.json(savedPortfolio);
    throw new Error(`unexpected portfolio fetch: ${url}`);
  });

  renderPage();

  const tonnes = await screen.findByLabelText<HTMLInputElement>(
    "Tonnes for Fixture Biochar Works",
  );
  expect(tonnes.value).toBe("25");
  expect(screen.getByLabelText<HTMLInputElement>("Portfolio name").value).toBe(
    "Saved mix",
  );
  // loaded slug means the primary action is an update, not a create
  expect(screen.getByRole("button", { name: "Update" })).toBeDefined();
});

test("updating a loaded portfolio PUTs in place and keeps the URL", async () => {
  nav.searchParams = new URLSearchParams("slug=abc123xyz");
  routeFetch((url, init) => {
    if (url === "/api/portfolios/abc123xyz" && init?.method === "PUT")
      return Response.json({ slug: "abc123xyz" });
    if (url === "/api/portfolios/abc123xyz")
      return Response.json(savedPortfolio);
    throw new Error(`unexpected portfolio fetch: ${url}`);
  });

  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "Update" }));
  await screen.findByText(/Saved/);

  const putCall = fetchMock.mock.calls.find(
    ([, init]) => init?.method === "PUT",
  );
  expect(String(putCall?.[0])).toBe("/api/portfolios/abc123xyz");
  // the slug never changes on update, so no navigation happens
  expect(nav.push).not.toHaveBeenCalled();
});

test("a loaded draft still updates after a detour drops the slug from the URL", async () => {
  // no ?slug in the URL, but the draft's provenance lives in the store —
  // saving must PUT to the source, not fork a new portfolio via POST
  useDraftStore.getState().loadFrom(savedPortfolio);
  routeFetch((url, init) => {
    if (url === "/api/portfolios/abc123xyz" && init?.method === "PUT")
      return Response.json({ slug: "abc123xyz" });
    throw new Error(
      `unexpected portfolio fetch: ${init?.method ?? "GET"} ${url}`,
    );
  });

  renderPage();
  fireEvent.click(screen.getByRole("button", { name: "Update" }));
  await screen.findByText(/Saved/);

  expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(
    false,
  );
  // the URL regains the slug so the address is shareable again
  expect(nav.push).toHaveBeenCalledWith("/build?slug=abc123xyz");
});

test("an unknown slug shows the inline not-found state", async () => {
  nav.searchParams = new URLSearchParams("slug=doesnotexist");
  routeFetch(() => Response.json({ error: "not found" }, { status: 404 }));

  renderPage();

  expect(await screen.findByText("Portfolio not found")).toBeDefined();
  expect(screen.queryByLabelText("Portfolio name")).toBeNull();
  expect(
    screen.getByRole("link", { name: "Start a new portfolio" }),
  ).toBeDefined();
});
