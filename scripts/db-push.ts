// Copy the demo snapshot (data/seed.db, or SOURCE_DB) into a hosted Turso/libSQL database.
// Usage: TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... npm run db:push [-- --force]
// Without --force it refuses to touch a database that already has products.
import { DatabaseSync } from "node:sqlite";
import { createClient } from "@libsql/client";
import { SCHEMA } from "../src/server/schema.ts";

const url = process.env.TURSO_DATABASE_URL;
if (!url) { console.error("Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN)."); process.exit(1); }
const force = process.argv.includes("--force");
const src = new DatabaseSync(process.env.SOURCE_DB || "data/seed.db", { readOnly: true });
const dst = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

await dst.executeMultiple(SCHEMA.replace(/PRAGMA journal_mode = WAL;\n?/, ""));
const existing = Number((await dst.execute("SELECT COUNT(*) n FROM products")).rows[0].n);
if (existing > 0 && !force) { console.error(`Target already has ${existing} products. Re-run with --force to replace all data.`); process.exit(1); }

const tables = (src.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[]).map((t) => t.name);
await dst.execute("PRAGMA foreign_keys = OFF");
// Make sure every source column exists on the target (older targets), then replace the rows.
for (const t of tables) {
  const cols = (src.prepare(`PRAGMA table_info(${t})`).all() as { name: string; type: string; dflt_value: string | null; notnull: number }[]);
  const have = new Set((await dst.execute(`PRAGMA table_info(${t})`)).rows.map((r) => String(r.name)));
  for (const c of cols) if (!have.has(c.name)) {
    const def = c.dflt_value !== null ? ` DEFAULT ${c.dflt_value}` : "";
    await dst.execute(`ALTER TABLE ${t} ADD COLUMN ${c.name} ${c.type}${c.notnull && def ? " NOT NULL" : ""}${def}`);
  }
  const rows = src.prepare(`SELECT * FROM ${t}`).all() as Record<string, unknown>[];
  const names = cols.map((c) => c.name);
  const stmts = [{ sql: `DELETE FROM ${t}`, args: [] as (string | number | null)[] }];
  for (const r of rows) stmts.push({ sql: `INSERT INTO ${t}(${names.join(",")}) VALUES(${names.map(() => "?").join(",")})`, args: names.map((n) => r[n] as string | number | null) });
  for (let i = 0; i < stmts.length; i += 200) await dst.batch(stmts.slice(i, i + 200), "write");
  console.log(`${t}: ${rows.length} rows`);
}
console.log("Done. Turso now holds the demo store data.");
