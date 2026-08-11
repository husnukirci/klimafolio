import Link from "next/link";

import type { ProjectWithScore } from "../server/queries";
import { QualityBadge } from "./QualityBadge";
import { METHOD_LABELS, PATHWAY_LABELS, formatEuroCents } from "./format";

export function ProjectTable({ projects }: { projects: ProjectWithScore[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-foreground/20 text-left text-xs tracking-wide text-foreground/60 uppercase">
            <th scope="col" className="py-2 pr-4 font-medium">
              Project
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Method
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Pathway
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Vintage
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              Price / t
            </th>
            <th scope="col" className="py-2 font-medium">
              Quality
            </th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr
              key={project.id}
              className="border-b border-foreground/10 hover:bg-foreground/[0.04]"
            >
              <td className="max-w-72 py-2.5 pr-4">
                <Link
                  href={`/projects/${project.id}`}
                  className="rounded-xs font-medium underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
                >
                  {project.name}
                </Link>
                <div className="truncate text-xs text-foreground/60">
                  {project.registry} · {project.country}
                </div>
              </td>
              <td className="py-2.5 pr-4">
                <span className="inline-block rounded-full border border-foreground/20 px-2 py-0.5 text-xs whitespace-nowrap">
                  {METHOD_LABELS[project.method]}
                </span>
              </td>
              <td className="py-2.5 pr-4">{PATHWAY_LABELS[project.pathway]}</td>
              <td className="py-2.5 pr-4 font-mono tabular-nums">
                {project.vintage}
              </td>
              <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                {formatEuroCents(project.priceCentsPerTonne)}
              </td>
              <td className="py-2.5">
                <QualityBadge quality={project.quality} band={project.band} />
                <div
                  className="max-w-64 truncate text-xs text-foreground/60"
                  title={project.topDriver}
                >
                  {project.topDriver}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
