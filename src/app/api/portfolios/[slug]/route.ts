import { NextResponse } from "next/server";

import { portfolioDataSchema } from "@/server/apiSchemas";
import { badRequest, notFound, readJson } from "@/server/http";
import { getPortfolio, updatePortfolio } from "@/server/queries";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { slug } = await params;
  const portfolio = await getPortfolio(slug);
  if (!portfolio) return notFound();
  return NextResponse.json(portfolio);
}

export async function PUT(request: Request, { params }: Params) {
  const { slug } = await params;
  const parsed = portfolioDataSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error);
  const updated = await updatePortfolio(slug, parsed.data);
  if (!updated) return notFound();
  return NextResponse.json({ slug });
}
