import { NextResponse } from "next/server";

import { portfolioDataSchema } from "@/server/apiSchemas";
import { badRequest, badRequestMessage, readJson } from "@/server/http";
import { UnknownProjectError, createPortfolio } from "@/server/queries";

export async function POST(request: Request) {
  const parsed = portfolioDataSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error);
  try {
    const { slug } = await createPortfolio(parsed.data);
    return NextResponse.json({ slug }, { status: 201 });
  } catch (error) {
    if (error instanceof UnknownProjectError)
      return badRequestMessage(error.message);
    throw error;
  }
}
