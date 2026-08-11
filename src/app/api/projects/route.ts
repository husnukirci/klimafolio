import { NextResponse } from "next/server";

import { projectFiltersSchema } from "@/server/apiSchemas";
import { badRequest } from "@/server/http";
import { listProjects } from "@/server/queries";

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = projectFiltersSchema.safeParse(params);
  if (!parsed.success) return badRequest(parsed.error);
  return NextResponse.json(await listProjects(parsed.data));
}
