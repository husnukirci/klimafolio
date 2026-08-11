export type Pathway = "removal" | "avoidance";

export type Method =
  | "biochar"
  | "dac"
  | "reforestation"
  | "cookstoves"
  | "soil_carbon"
  | "enhanced_weathering";

export interface SubScores {
  additionality: number;
  durability: number;
  mrv: number;
  coBenefits: number;
  deliveryRisk: number; // all 0-100, risk-side: higher = riskier
}

export interface Project {
  id: string;
  name: string;
  pathway: Pathway;
  method: Method;
  registry: string;
  country: string;
  vintage: number;
  priceCentsPerTonne: number;
  availableTonnes: number;
  sub: SubScores;
  description: string;
}

export interface Allocation {
  projectId: string;
  tonnes: number; // >= 1
}

export interface TargetProfile {
  budgetCents: number | null;
  minRemovalShare: number | null; // 0-1
  vintageMin: number | null;
  vintageMax: number | null;
  qualityFloor: number | null; // 0-100
}

export interface PortfolioData {
  name: string;
  target: TargetProfile;
  allocations: Allocation[];
}
