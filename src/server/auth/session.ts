import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { and, eq, gt, inArray } from "drizzle-orm";
import { getDb, getEnv, schema } from "@/server/db";
import { randomToken, sha256Hex } from "./password";
import type { Role } from "@/server/db/schema";

export const SESSION_COOKIE = "am4_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string; email: string; name: string; role: Role; locale: string; phone: string | null; country: string | null;
};

const STAFF_ROLES: Role[] = ["staff", "admin", "super_admin"];
const ADMIN_ROLES: Role[] = ["admin", "super_admin"];
export const isStaff = (u?: Pick<SessionUser, "role"> | null) => !!u && STAFF_ROLES.includes(u.role);
export const isAdmin = (u?: Pick<SessionUser, "role"> | null) => !!u && ADMIN_ROLES.includes(u.role);

async function secureCookies() {
  const env = await getEnv();
  return (env.SITE_URL || "").startsWith("https://");
}

export async function createSession(userId: string) {
  const token = randomToken();
  const db = await getDb();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  const ua = (await headers()).get("user-agent")?.slice(0, 200) ?? null;
  await db.insert(schema.sessions).values({ id: await sha256Hex(token), userId, expiresAt, userAgent: ua });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", secure: await secureCookies(), expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, await sha256Hex(token)));
  }
  jar.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  try {
    const db = await getDb();
    const rows = await db
      .select({
        id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role, locale: schema.users.locale,
        phone: schema.users.phone, country: schema.users.country, isActive: schema.users.isActive,
      })
      .from(schema.sessions)
      .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
      .where(and(eq(schema.sessions.id, await sha256Hex(token)), gt(schema.sessions.expiresAt, new Date())))
      .limit(1);
    const u = rows[0];
    if (!u || !u.isActive) return null;
    const { isActive: _active, ...user } = u;
    return user;
  } catch (err) {
    console.error("[auth] session lookup failed", err);
    return null;
  }
});

export class AuthError extends Error {
  constructor(public code: "unauthenticated" | "forbidden") { super(code); }
}

/** For server actions: throws if not signed in. Pages rely on the layouts' redirects. */
export async function requireUser(): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) throw new AuthError("unauthenticated");
  return u;
}
export async function requireStaff(): Promise<SessionUser> {
  const u = await requireUser();
  if (!isStaff(u)) throw new AuthError("forbidden");
  return u;
}
export async function requireAdmin(): Promise<SessionUser> {
  const u = await requireUser();
  if (!isAdmin(u)) throw new AuthError("forbidden");
  return u;
}

/**
 * Bootstrap only: an email listed in the ADMIN_EMAILS var becomes super administrator when it registers
 * or signs in, but only while no administrator exists yet. Later admins are promoted in the admin area.
 * There is no email verification, so register the owner account right after the first deploy.
 */
export async function bootstrapRole(email: string): Promise<Role | null> {
  const env = (await getEnv()) as unknown as Record<string, string | undefined>;
  const list = String(env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!list.includes(email.toLowerCase())) return null;
  const db = await getDb();
  const admin = await db.query.users.findFirst({ where: inArray(schema.users.role, ADMIN_ROLES), columns: { email: true } });
  if (admin && admin.email.toLowerCase() !== email.toLowerCase()) return null;
  return "super_admin";
}
