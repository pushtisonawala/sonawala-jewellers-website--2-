import { execSync } from "node:child_process";

/** Rebuilds the separate *_test database. Refuses to run against anything else. */
export default function setup() {
  const url = (process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL?.replace(/\/([^/?]+)(\?|$)/, "/$1_test$2")) || "";
  if (!/_test(\?|$)/.test(url)) throw new Error("The test database name must end in _test.");
  const env = { ...process.env, DATABASE_URL: url };
  // The tests own this database, so its schema is dropped and rebuilt every run.
  execSync("npx prisma db execute --stdin --url \"$DATABASE_URL\"", { env, input: 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;', stdio: ["pipe", "ignore", "inherit"], shell: "/bin/sh" });
  execSync("npx prisma migrate deploy", { env, stdio: ["ignore", "ignore", "inherit"] });
}
