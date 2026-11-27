"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { bootstrapRole, createSession, destroySession, isStaff } from "@/server/auth/session";
import { guarded, limit, obj, str, ActionError, type ActionState } from "@/server/action-utils";
import { loginSchema, registerSchema } from "@/server/validation/account";
import { routing } from "@/i18n/routing";

/** Only same-site relative paths are accepted as a post-login destination. */
function safeNext(next: string | undefined, locale: string, fallback: string) {
  if (next && /^\/(en|fa)(\/[\w\-/?=&%.]*)?$/.test(next) && !next.startsWith("//")) return next;
  return `/${locale}${fallback}`;
}
const loc = (fd: FormData) => {
  const l = str(fd, "locale") ?? "en";
  return (routing.locales as readonly string[]).includes(l) ? l : routing.defaultLocale;
};

export async function register(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let dest = "";
  const res = await guarded(async () => {
    await limit("register", 10, 3600);
    const data = registerSchema.parse(obj(fd));
    const db = await getDb();
    const existing = await db.query.users.findFirst({ where: eq(schema.users.email, data.email), columns: { id: true } });
    if (existing) return { status: "error", errors: { email: "email_taken" } };
    const id = crypto.randomUUID();
    await db.insert(schema.users).values({
      id, email: data.email, name: data.name, locale: data.locale, passwordHash: await hashPassword(data.password),
      role: (await bootstrapRole(data.email)) ?? "customer", lastLoginAt: new Date(),
    });
    await createSession(id);
    dest = safeNext(str(fd, "next"), loc(fd), "/account");
    return { status: "success" };
  });
  if (res.status === "success" && dest) redirect(dest);
  return res;
}

export async function login(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let dest = "";
  const res = await guarded(async () => {
    const data = loginSchema.parse(obj(fd));
    await limit(`login:${data.email}`, 8, 900);
    const db = await getDb();
    const user = await db.query.users.findFirst({ where: eq(schema.users.email, data.email) });
    // Same message whether the email or the password is wrong.
    if (!user || !user.isActive || !(await verifyPassword(data.password, user.passwordHash))) throw new ActionError("invalid_credentials");
    const promoted = await bootstrapRole(user.email);
    await db.update(schema.users).set({ lastLoginAt: new Date(), ...(promoted && user.role !== promoted ? { role: promoted } : {}) }).where(eq(schema.users.id, user.id));
    await createSession(user.id);
    const role = promoted ?? user.role;
    dest = safeNext(str(fd, "next"), loc(fd), isStaff({ role }) ? "/admin" : "/account");
    return { status: "success" };
  });
  if (res.status === "success" && dest) redirect(dest);
  return res;
}

export async function logout(fd: FormData) {
  await destroySession();
  redirect(`/${loc(fd)}`);
}
