import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    env: {
      // matches docker-compose.yml; CI and developers can override
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgres://klimafolio:klimafolio@localhost:5432/klimafolio",
    },
  },
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
    },
  },
});
