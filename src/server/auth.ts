import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "./db";
import { env } from "./env";
import { digest, newToken } from "./crypto";
import { forbidden, unauthenticated } from "./errors";
import type { Permission } from "@/lib/permissions";

const SESSION = "ssj_session";
const CART = "ssj_cart";
const AI = "ssj_ai";
const DAY = 86_400_000;

async function setCookie(name: string, value: string, days: number) {
  (await cookies()).set(name, value, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: days * 86_400,
    secure: env().APP_URL.startsWith("https://"),
  });
}

export type SessionUser = { id: string; email: string; name: string; phone: string | null; role: string; roleName: string; permissions: string[] };

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { tokenHash: digest(token) }, include: { user: { include: { role: true } } } });
  if (!s || s.expiresAt < new Date() || !s.user.isActive) return null;
  const { id, email, name, phone, role } = s.user;
  return { id, email, name, phone, role: role.key, roleName: role.name, permissions: role.permissions };
});

export const can = (user: SessionUser | null, p: Permission) => Boolean(user?.permissions.includes(p));

export async function requireUser() {
  const user = await getUser();
  if (!user) throw unauthenticated();
  return user;
}
export async function requirePermission(p: Permission) {
  const user = await requireUser();
  if (!can(user, p)) throw forbidden();
  return user;
}

export async function startSession(userId: string) {
  const token = newToken();
  await db.session.create({ data: { tokenHash: digest(token), userId, expiresAt: new Date(Date.now() + 30 * DAY) } });
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await setCookie(SESSION, token, 30);
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: digest(token) } });
  jar.delete(SESSION);
  jar.delete(AI);
}

export type CartOwner = { userId?: string; token?: string };
export async function cartOwner(): Promise<CartOwner> {
  const user = await getUser();
  return user ? { userId: user.id } : { token: (await cookies()).get(CART)?.value };
}
/** Same as cartOwner, but gives an anonymous visitor a cart cookie. Route handlers only. */
export async function ensureCartOwner(): Promise<CartOwner> {
  const owner = await cartOwner();
  if (owner.userId || owner.token) return owner;
  const token = newToken();
  await setCookie(CART, token, 60);
  return { token };
}
export async function takeGuestCartToken() {
  const jar = await cookies();
  const token = jar.get(CART)?.value;
  if (token) jar.delete(CART);
  return token;
}

export async function aiToken(create: true): Promise<string>;
export async function aiToken(create?: false): Promise<string | undefined>;
export async function aiToken(create = false) {
  const existing = (await cookies()).get(AI)?.value;
  if (existing || !create) return existing;
  const token = newToken();
  await setCookie(AI, token, 7);
  return token;
}
export async function clearAiToken() {
  (await cookies()).delete(AI);
}
