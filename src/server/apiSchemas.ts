import { z } from "zod";

export const projectFiltersSchema = z.object({
  pathway: z.enum(["removal", "avoidance"]).optional(),
  method: z
    .enum([
      "biochar",
      "dac",
      "reforestation",
      "cookstoves",
      "soil_carbon",
      "enhanced_weathering",
    ])
    .optional(),
  registry: z.string().min(1).optional(),
  vintageMin: z.coerce.number().int().min(1990).max(2100).optional(),
  vintageMax: z.coerce.number().int().min(1990).max(2100).optional(),
  qualityMin: z.coerce.number().int().min(0).max(100).optional(),
  priceMaxCents: z.coerce.number().int().min(0).optional(),
  q: z.string().min(1).optional(),
  sort: z.enum(["quality", "price", "vintage"]).default("quality"),
  page: z.coerce.number().int().min(1).default(1),
});

const allocationSchema = z.object({
  projectId: z.string().min(1),
  tonnes: z.number().int().min(1),
});

const targetProfileSchema = z.object({
  budgetCents: z.number().int().min(0).nullable().default(null),
  minRemovalShare: z.number().min(0).max(1).nullable().default(null),
  vintageMin: z.number().int().min(1990).max(2100).nullable().default(null),
  vintageMax: z.number().int().min(1990).max(2100).nullable().default(null),
  qualityFloor: z.number().min(0).max(100).nullable().default(null),
});

export const portfolioDataSchema = z.object({
  name: z.string().min(1).max(200),
  target: targetProfileSchema,
  allocations: z.array(allocationSchema).min(1),
});
