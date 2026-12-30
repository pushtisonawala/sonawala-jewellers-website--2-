import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const PARAMS = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const derive = (password: string, salt: Buffer, opts: ScryptOptions) =>
  new Promise<Buffer>((ok, fail) => scrypt(password, salt, 32, opts, (e, k) => (e ? fail(e) : ok(k))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password.normalize("NFKC"), salt, PARAMS);
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [, N, r, p, salt, key] = stored.split("$");
  if (!key) return false;
  const actual = await derive(password.normalize("NFKC"), Buffer.from(salt, "base64"), {
    N: Number(N), r: Number(r), p: Number(p), maxmem: PARAMS.maxmem,
  });
  return timingSafeEqual(actual, Buffer.from(key, "base64"));
}

export const newToken = () => randomBytes(32).toString("base64url");
/** Tokens are high-entropy, so a plain digest is enough to store them safely. */
export const digest = (token: string) => createHash("sha256").update(token).digest("hex");
export const hmac = (secret: string, body: string | Buffer) => createHmac("sha256", secret).update(body).digest("hex");
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
