import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "@/db/schema";

const MIGRATIONS_DIR = join(process.cwd(), "src/db/migrations");

function migrationSql(): string {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => readFileSync(join(MIGRATIONS_DIR, file), "utf8"))
    .join("\n--> statement-breakpoint\n");
}

export async function createTestDatabase() {
  const client = new PGlite();
  await client.exec(migrationSql());
  const db = drizzle(client, { schema });
  return { client, db };
}
