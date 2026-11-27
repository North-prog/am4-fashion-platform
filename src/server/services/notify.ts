import "server-only";
import { eq } from "drizzle-orm";
import { getDb, getEnv, schema } from "@/server/db";
import { getEmailProvider } from "@/server/providers/email";
import { siteUrl } from "@/lib/site-url";

/**
 * Notifies a customer in their account (always) and by email (through the configured provider).
 * Email failures are logged and never block the action that triggered them.
 */
export async function notifyUser(userId: string, msg: { title: string; body?: string; href?: string; orderId?: string }) {
  const db = await getDb();
  await db.insert(schema.notifications).values({ id: crypto.randomUUID(), userId, orderId: msg.orderId, title: msg.title, body: msg.body, href: msg.href });
  try {
    const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId), columns: { email: true, name: true } });
    if (!user) return;
    const env = await getEnv();
    const link = msg.href ? `\n\n${siteUrl()}${msg.href}` : "";
    const res = await getEmailProvider(env).send({ to: user.email, subject: msg.title, text: `${user.name},\n\n${msg.body ?? msg.title}${link}` });
    if (!res.ok) console.error("[notify] email failed:", res.error);
  } catch (err) {
    console.error("[notify] email error:", err);
  }
}

/** Sends a plain notification to the atelier inbox (NOTIFY_EMAIL or the contact email). */
export async function notifyStaff(subject: string, text: string) {
  try {
    const env = await getEnv();
    const db = await getDb();
    const row = await db.query.siteSettings.findFirst({ where: eq(schema.siteSettings.id, "site") });
    const to = env.NOTIFY_EMAIL || row?.data.contact.email;
    if (!to) return;
    const res = await getEmailProvider(env).send({ to, subject, text });
    if (!res.ok) console.error("[notify] staff email failed:", res.error);
  } catch (err) {
    console.error("[notify] staff email error:", err);
  }
}
