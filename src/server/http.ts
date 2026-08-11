import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function badRequest(error: ZodError): NextResponse {
  return NextResponse.json(
    { error: "invalid request", issues: error.issues },
    { status: 400 },
  );
}

export function badRequestMessage(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound(): NextResponse {
  return NextResponse.json({ error: "not found" }, { status: 404 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
