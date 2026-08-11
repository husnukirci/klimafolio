import { NextResponse } from "next/server";

import { notFound } from "@/server/http";
import { getProject } from "@/server/queries";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) return notFound();
  return NextResponse.json(project);
}
