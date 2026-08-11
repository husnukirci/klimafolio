/**
 * Deterministic synthetic-catalog generator. Running it twice produces a
 * byte-identical src/db/seed-data.json (fixed PRNG seed, no timestamps).
 * All registries, sites, and projects are invented; see the _disclaimer
 * field written into the output file.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { Method, Pathway, Project, SubScores } from "../src/domain";

export const SEED = 0x5eed_c0de;

export const DISCLAIMER =
  "Synthetic illustrative data. Every project, registry, site name, price, and score in this file is generated; any resemblance to real projects, companies, or registries is coincidental.";

export const REGISTRIES = [
  "Quillmara Carbon Registry",
  "Ymberlyn Verification Compact",
  "Vorquenna Climate Standard",
  "Skelvara Offset Ledger",
] as const;

export interface SeedFile {
  _disclaimer: string;
  projects: Project[];
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface MethodProfile {
  count: number;
  avoidanceShare: number; // fraction of projects labelled avoidance
  priceEur: [number, number];
  tonnes: [number, number];
  vintage: [number, number];
  countries: string[];
  labels: { removal: string[]; avoidance: string[] };
  sub: SubScores; // base profile; jitter applied per project
  blurb: { removal: string; avoidance: string };
}

const METHOD_PROFILES: Record<Method, MethodProfile> = {
  biochar: {
    count: 12,
    avoidanceShare: 0,
    priceEur: [95, 180],
    tonnes: [2000, 15000],
    vintage: [2021, 2026],
    countries: ["Germany", "Sweden", "Finland", "Austria", "Canada"],
    labels: {
      removal: ["Biochar Initiative", "Biochar Works", "Pyrolysis Facility"],
      avoidance: [],
    },
    sub: {
      additionality: 72,
      durability: 76,
      mrv: 66,
      coBenefits: 58,
      deliveryRisk: 34,
    },
    blurb: {
      removal:
        "Converts residual biomass into biochar through slow pyrolysis and works the carbon into agricultural soils.",
      avoidance: "",
    },
  },
  dac: {
    count: 10,
    avoidanceShare: 0,
    priceEur: [380, 600],
    tonnes: [400, 4000],
    vintage: [2022, 2026],
    countries: ["Iceland", "Norway", "United States", "Switzerland", "Canada"],
    labels: {
      removal: ["Direct Air Capture Hub", "DAC Facility", "Air Capture Plant"],
      avoidance: [],
    },
    sub: {
      additionality: 90,
      durability: 94,
      mrv: 89,
      coBenefits: 24,
      deliveryRisk: 46,
    },
    blurb: {
      removal:
        "Captures carbon dioxide directly from ambient air and stores it in geological formations under long-term monitoring.",
      avoidance: "",
    },
  },
  reforestation: {
    count: 16,
    avoidanceShare: 0.45,
    priceEur: [8, 40],
    tonnes: [20000, 120000],
    vintage: [2019, 2025],
    countries: ["Brazil", "Colombia", "Ghana", "Indonesia", "Kenya", "Vietnam"],
    labels: {
      removal: [
        "Reforestation Project",
        "Afforestation Programme",
        "Watershed Restoration",
      ],
      avoidance: ["Forest Conservation Area", "Forest Protection Compact"],
    },
    sub: {
      additionality: 55,
      durability: 44,
      mrv: 54,
      coBenefits: 82,
      deliveryRisk: 40,
    },
    blurb: {
      removal:
        "Plants and manages native tree species on degraded land, sequestering carbon in growing biomass over decades.",
      avoidance:
        "Protects standing forest from documented clearing pressure, avoiding the emissions its loss would release.",
    },
  },
  cookstoves: {
    count: 14,
    avoidanceShare: 1,
    priceEur: [4, 15],
    tonnes: [50000, 200000],
    vintage: [2019, 2024],
    countries: ["Kenya", "Uganda", "Malawi", "Bangladesh", "Nepal", "Rwanda"],
    labels: {
      removal: [],
      avoidance: ["Clean Cookstove Programme", "Household Stove Initiative"],
    },
    sub: {
      additionality: 60,
      durability: 28,
      mrv: 44,
      coBenefits: 92,
      deliveryRisk: 30,
    },
    blurb: {
      removal: "",
      avoidance:
        "Distributes efficient household stoves that cut fuelwood demand, avoiding emissions and indoor air pollution.",
    },
  },
  soil_carbon: {
    count: 14,
    avoidanceShare: 0.3,
    priceEur: [15, 45],
    tonnes: [10000, 80000],
    vintage: [2020, 2026],
    countries: ["Australia", "Argentina", "United States", "Spain", "France"],
    labels: {
      removal: [
        "Soil Carbon Programme",
        "Regenerative Grazing Initiative",
        "Cover Cropping Scheme",
      ],
      avoidance: ["Grassland Conservation Compact"],
    },
    sub: {
      additionality: 56,
      durability: 40,
      mrv: 41,
      coBenefits: 70,
      deliveryRisk: 36,
    },
    blurb: {
      removal:
        "Shifts farmland to regenerative practices that build soil organic carbon, verified through periodic sampling.",
      avoidance:
        "Keeps carbon-rich grassland out of conversion to cropland, avoiding the soil carbon losses tillage would cause.",
    },
  },
  enhanced_weathering: {
    count: 14,
    avoidanceShare: 0,
    priceEur: [150, 350],
    tonnes: [1000, 10000],
    vintage: [2022, 2026],
    countries: [
      "United Kingdom",
      "Netherlands",
      "India",
      "Brazil",
      "United States",
    ],
    labels: {
      removal: [
        "Enhanced Weathering Trial",
        "Basalt Spreading Programme",
        "Rock Weathering Project",
      ],
      avoidance: [],
    },
    sub: {
      additionality: 84,
      durability: 90,
      mrv: 58,
      coBenefits: 46,
      deliveryRisk: 50,
    },
    blurb: {
      removal:
        "Spreads finely ground silicate rock on farmland, where natural weathering binds atmospheric carbon dioxide as bicarbonate.",
      avoidance: "",
    },
  },
};

const SITE_START = [
  "Kel",
  "Vor",
  "Nal",
  "Tir",
  "Bren",
  "Osk",
  "Dun",
  "Sel",
  "Har",
  "Fen",
  "Gal",
  "Rud",
  "Mor",
  "Tal",
];
const SITE_MIDDLE = [
  "ma",
  "vi",
  "da",
  "po",
  "que",
  "li",
  "sa",
  "bo",
  "te",
  "ru",
  "do",
  "ne",
];
const SITE_END = [
  "rra",
  "ken",
  "dal",
  "via",
  "mor",
  "lin",
  "gas",
  "ton",
  "byn",
  "wick",
  "holm",
  "field",
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function buildSeedFile(): SeedFile {
  const rng = mulberry32(SEED);
  const randInt = (min: number, max: number) =>
    min + Math.floor(rng() * (max - min + 1));
  const pick = <T>(items: readonly T[]): T => {
    const item = items[randInt(0, items.length - 1)];
    if (item === undefined) throw new Error("pick from empty list");
    return item;
  };
  const jitterScore = (base: number, spread: number) =>
    clamp(base + randInt(-spread, spread), 4, 98);

  const usedSites = new Set<string>();
  const siteName = (): string => {
    for (;;) {
      const candidate = pick(SITE_START) + pick(SITE_MIDDLE) + pick(SITE_END);
      if (!usedSites.has(candidate)) {
        usedSites.add(candidate);
        return candidate;
      }
    }
  };

  const projects: Project[] = [];
  const methods = Object.keys(METHOD_PROFILES) as Method[];

  for (const method of methods) {
    const profile = METHOD_PROFILES[method];
    for (let i = 0; i < profile.count; i++) {
      const pathway: Pathway =
        rng() < profile.avoidanceShare ? "avoidance" : "removal";
      const labels = profile.labels[pathway];
      const site = siteName();
      const country = pick(profile.countries);
      const vintage = randInt(profile.vintage[0], profile.vintage[1]);
      const priceCentsPerTonne = randInt(
        profile.priceEur[0] * 100,
        profile.priceEur[1] * 100,
      );
      const registry = pick(REGISTRIES);
      const availableTonnes =
        randInt(profile.tonnes[0] / 10, profile.tonnes[1] / 10) * 10;
      const sub: SubScores = {
        additionality: jitterScore(profile.sub.additionality, 16),
        durability: jitterScore(profile.sub.durability, 12),
        mrv: jitterScore(profile.sub.mrv, 14),
        coBenefits: jitterScore(profile.sub.coBenefits, 14),
        deliveryRisk: jitterScore(profile.sub.deliveryRisk, 14),
      };
      projects.push({
        id: `prj-${String(projects.length + 1).padStart(3, "0")}`,
        name: `${site} ${pick(labels)}`,
        pathway,
        method,
        registry,
        country,
        vintage,
        priceCentsPerTonne,
        availableTonnes,
        sub,
        description: `${profile.blurb[pathway]} Located in ${country} with a ${vintage} vintage, listed under the ${registry}.`,
      });
    }
  }

  return { _disclaimer: DISCLAIMER, projects };
}

export function serializeSeedFile(file: SeedFile): string {
  return `${JSON.stringify(file, null, 2)}\n`;
}

const isMain =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const outPath = join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "src",
    "db",
    "seed-data.json",
  );
  writeFileSync(outPath, serializeSeedFile(buildSeedFile()));
  console.log(`wrote ${outPath}`);
}
