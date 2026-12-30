// One command for local work: starts a private Postgres, prepares it, then runs the site.
// The database lives in .local-db and is kept between runs. Nothing is installed system-wide.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

if (!existsSync(".env")) {
  const env = readFileSync(".env.example", "utf8").replace('CRON_SECRET=""', `CRON_SECRET="${randomBytes(32).toString("hex")}"`);
  writeFileSync(".env", env, { mode: 0o600 });
  console.log("Created .env from .env.example.");
}
process.loadEnvFile(".env");

const url = new URL(process.env.DATABASE_URL);
let pg = null;
if (["127.0.0.1", "localhost"].includes(url.hostname) && url.port === "5433") {
  pg = new EmbeddedPostgres({ databaseDir: "./.local-db", user: "postgres", password: "postgres", port: 5433, persistent: true, initdbFlags: ["--encoding=UTF8", "--locale=C", "--lc-messages=C"], onLog: () => {} });
  if (!existsSync(".local-db/PG_VERSION")) await pg.initialise();
  await pg.start();
  for (const name of ["sonawala", "sonawala_test"]) await pg.createDatabase(name).catch(() => {});
}
const stop = async (code = 0) => { await pg?.stop().catch(() => {}); process.exit(code); };
const run = (args) => spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" }).status === 0;
if (!run(["prisma", "generate"]) || !run(["prisma", "migrate", "deploy"]) || !run(["tsx", "prisma/seed.ts"])) await stop(1);

// Started directly rather than through npx, so stopping this script always stops the site too.
const web = spawn(process.execPath, ["node_modules/next/dist/bin/next", process.argv[2] === "start" ? "start" : "dev"], { stdio: "inherit" });
web.on("exit", (code) => stop(code ?? 0));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => web.kill(s));
