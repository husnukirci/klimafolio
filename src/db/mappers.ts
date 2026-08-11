import type { Project } from "../domain";
import type { NewProjectRow, ProjectRow } from "./schema";

export function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    pathway: row.pathway,
    method: row.method,
    registry: row.registry,
    country: row.country,
    vintage: row.vintage,
    priceCentsPerTonne: row.priceCentsPerTonne,
    availableTonnes: row.availableTonnes,
    sub: {
      additionality: row.subAdditionality,
      durability: row.subDurability,
      mrv: row.subMrv,
      coBenefits: row.subCoBenefits,
      deliveryRisk: row.subDeliveryRisk,
    },
    description: row.description,
  };
}

export function projectToRow(project: Project): NewProjectRow {
  return {
    id: project.id,
    name: project.name,
    pathway: project.pathway,
    method: project.method,
    registry: project.registry,
    country: project.country,
    vintage: project.vintage,
    priceCentsPerTonne: project.priceCentsPerTonne,
    availableTonnes: project.availableTonnes,
    subAdditionality: project.sub.additionality,
    subDurability: project.sub.durability,
    subMrv: project.sub.mrv,
    subCoBenefits: project.sub.coBenefits,
    subDeliveryRisk: project.sub.deliveryRisk,
    description: project.description,
  };
}
