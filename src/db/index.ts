import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as httpDrizzle } from "drizzle-orm/neon-http";
import { drizzle as wsDrizzle } from "drizzle-orm/neon-serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

function connectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return url;
}

let httpClient: Db | undefined;

export function getDb(): Db {
  httpClient ??= httpDrizzle(neon(connectionString()), { schema });
  return httpClient;
}

export const lazyDb: Db = new Proxy({} as Db, {
  get: (_target, property: string | symbol) =>
    Reflect.get(getDb() as object, property),
});

export async function withTransaction<T>(
  run: (tx: Db) => Promise<T>,
): Promise<T> {
  const pool = new Pool({ connectionString: connectionString() });

  try {
    const db = wsDrizzle(pool, { schema });
    return await db.transaction((tx) => run(tx));
  } finally {
    await pool.end();
  }
}
