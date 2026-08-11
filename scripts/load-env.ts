// Imported first by CLI scripts so DATABASE_URL from .env is set before
// src/db/client.ts reads it at module load.
try {
  process.loadEnvFile();
} catch {
  // no .env file — rely on variables already in the environment (CI)
}
