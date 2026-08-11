import type { Metadata } from "next";
import Link from "next/link";

import { Builder } from "@/ui/builder/Builder.client";

export const metadata: Metadata = {
  title: "Portfolio builder — klimafolio",
};

export default function BuildPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex flex-col gap-1">
        <nav>
          <Link
            href="/"
            className="rounded-xs text-sm underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none"
          >
            ← Catalog
          </Link>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight">
          Portfolio builder
        </h1>
        <p className="text-sm text-foreground/60">
          Add projects, set tonnages and a target — aggregates and checks update
          as you type.
        </p>
      </header>
      <Builder />
    </main>
  );
}
