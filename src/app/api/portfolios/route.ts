import { NextResponse } from "next/server";

import { portfolioDataSchema } from "@/server/apiSchemas";
import { badRequest, readJson } from "@/server/http";
import { createPortfolio } from "@/server/queries";

export async function POST(request: Request) {
  const parsed = portfolioDataSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error);
  const { slug } = await createPortfolio(parsed.data);
  return NextResponse.json({ slug }, { status: 201 });
}
