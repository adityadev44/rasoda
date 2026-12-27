/* The database keeps each home: its cart, rules, links and orders. If it can't be reached, callers get null and carry on. */
import pg from "pg";

let pool: pg.Pool | undefined, downUntil = 0;

function connect() {
  if (pool) return pool;
  const url = process.env.DATABASE_URL!;
  pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 4000, query_timeout: 5000, allowExitOnIdle: true, ssl: /@(localhost|127\.0\.0\.1)[:/]/.test(url) ? false : { rejectUnauthorized: false } });
  pool.on("error", () => {}); // An idle connection was dropped. The next call opens another.
  return pool;
}

/** Codes like 08006 and "timeout" mean the database is away. Anything else is a mistake in the query, and trying again later won't help. */
export async function db<T extends pg.QueryResultRow>(sql: string, values: unknown[]): Promise<T[] | null> {
  if (!process.env.DATABASE_URL || Date.now() < downUntil) return null;
  try {
    return (await connect().query<T>(sql, values)).rows;
  } catch (e) {
    const code = (e as { code?: string }).code;
    console.warn(`database: ${code ?? "no answer"}`); // Never the values: they can hold what someone said.
    if (!code || !/^[0-9A-Z]{5}$/.test(code) || code.startsWith("08") || code.startsWith("57")) downUntil = Date.now() + 5000;
    return null;
  }
}
/** Opens a connection early, so the first save doesn't wait for it. */
export const warmDb = () => db("select 1", []);
