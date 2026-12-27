/* Creates or updates the tables. Run: node scripts/migrate.mjs
   Uses DATABASE_ADMIN_URL if there is one, else DATABASE_URL. */
import "./load.mjs";
import { readFileSync } from "node:fs";
import pg from "pg";

const url = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL;
if (!url) { console.log("Needs DATABASE_URL."); process.exit(1); }
const db = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } });
await db.connect();
await db.query(readFileSync("db/schema.sql", "utf8"));
console.log("Tables:", (await db.query("select table_name from information_schema.tables where table_schema = 'public' order by 1")).rows.map((r) => r.table_name).join(", "));
await db.end();
