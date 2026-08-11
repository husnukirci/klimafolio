import { z } from "zod";

const subScore = z.number().int().min(0).max(100);

export const seedProjectSchema = z.object({
  id: z.string().regex(/^prj-\d{3}$/),
  name: z.string().min(1),
  pathway: z.enum(["removal", "avoidance"]),
  method: z.enum([
    "biochar",
    "dac",
    "reforestation",
    "cookstoves",
    "soil_carbon",
    "enhanced_weathering",
  ]),
  registry: z.string().min(1),
  country: z.string().min(1),
  vintage: z.number().int().min(2019).max(2026),
  priceCentsPerTonne: z.number().int().min(400).max(60000),
  availableTonnes: z.number().int().min(1),
  sub: z.object({
    additionality: subScore,
    durability: subScore,
    mrv: subScore,
    coBenefits: subScore,
    deliveryRisk: subScore,
  }),
  description: z.string().min(1),
});

export const seedFileSchema = z.object({
  _disclaimer: z.string().min(1),
  projects: z.array(seedProjectSchema).min(60),
});

export type SeedProject = z.infer<typeof seedProjectSchema>;
