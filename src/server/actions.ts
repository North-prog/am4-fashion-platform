"use server";

import { headers } from "next/headers";
import { getDb, getEnv, schema } from "@/server/db";
import { hashIp, rateLimit } from "@/server/rate-limit";
import { getEmailProvider } from "@/server/providers/email";
import { bookingSchema, contactSchema, newsletterSchema, toFieldErrors, type FieldErrors } from "@/server/validation/forms";
import { getSettings } from "@/server/services/content";
import { routing } from "@/i18n/routing";

export type FormState = { status: "idle" | "success" | "error"; errors?: FieldErrors; message?: string };

async function requestContext() {
  const h = await headers();
  const ip = h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const env = await getEnv();
  const db = await getDb();
  const ipHash = await hashIp(ip, env.RATE_LIMIT_SALT || "am4");
  return { env, db, ipHash };
}

function localeOf(formData: FormData) {
  const l = String(formData.get("locale") || "");
  return (routing.locales as readonly string[]).includes(l) ? l : routing.defaultLocale;
}

/** Bots fill hidden fields; humans don't. */
function isSpam(formData: FormData) {
  return String(formData.get("website") || "").length > 0;
}

async function notifyStaff(env: CloudflareEnv, subject: string, text: string, replyTo?: string) {
  const settings = await getSettings();
  const to = env.NOTIFY_EMAIL || settings.contact.email;
  const result = await getEmailProvider(env).send({ to, subject, text, replyTo });
  if (!result.ok) console.error("[email] notification failed:", result.error);
}

export async function submitContact(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isSpam(formData)) return { status: "success" };
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: toFieldErrors(parsed.error) };
  try {
    const { env, db, ipHash } = await requestContext();
    if (!(await rateLimit(db, `contact:${ipHash}`, 5, 3600))) return { status: "error", message: "rate_limited" };
    const { consent: _c, ...data } = parsed.data;
    await db.insert(schema.contactMessages).values({ id: crypto.randomUUID(), ...data, locale: localeOf(formData), ipHash });
    await notifyStaff(env, `New ${data.kind.replace("_", " ")} enquiry from ${data.name}`,
      `${data.name} <${data.email}>\nPhone: ${data.phone ?? "-"}\nCountry: ${data.country ?? "-"}\nSubject: ${data.subject ?? "-"}\n\n${data.message}`, data.email);
    return { status: "success" };
  } catch (err) {
    console.error("[contact] failed:", err);
    return { status: "error", message: "server_error" };
  }
}

export async function subscribeNewsletter(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isSpam(formData)) return { status: "success" };
  const parsed = newsletterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: toFieldErrors(parsed.error) };
  try {
    const { db, ipHash } = await requestContext();
    if (!(await rateLimit(db, `newsletter:${ipHash}`, 10, 3600))) return { status: "error", message: "rate_limited" };
    await db.insert(schema.newsletterSubscribers)
      .values({ id: crypto.randomUUID(), email: parsed.data.email, locale: localeOf(formData) })
      .onConflictDoUpdate({ target: schema.newsletterSubscribers.email, set: { status: "subscribed", updatedAt: new Date() } });
    return { status: "success" };
  } catch (err) {
    console.error("[newsletter] failed:", err);
    return { status: "error", message: "server_error" };
  }
}

export async function requestBooking(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isSpam(formData)) return { status: "success" };
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", errors: toFieldErrors(parsed.error) };
  try {
    const { env, db, ipHash } = await requestContext();
    if (!(await rateLimit(db, `booking:${ipHash}`, 5, 3600))) return { status: "error", message: "rate_limited" };
    const d = parsed.data;
    const preferredDates = [d.date1, d.date2].filter(Boolean);
    await db.insert(schema.contactMessages).values({
      id: crypto.randomUUID(), kind: "consultation", name: d.name, email: d.email, phone: d.phone, country: d.country,
      subject: `${d.appointmentType} (${d.mode})`, message: d.message ?? "", locale: localeOf(formData), ipHash,
      meta: { appointmentType: d.appointmentType, mode: d.mode, preferredDates, timeOfDay: d.timeOfDay },
    });
    await notifyStaff(env, `Appointment request: ${d.appointmentType} from ${d.name}`,
      `${d.name} <${d.email}>\nPhone: ${d.phone ?? "-"}\nCountry: ${d.country ?? "-"}\nType: ${d.appointmentType}, ${d.mode}\nPreferred: ${preferredDates.join(", ")} (${d.timeOfDay})\n\n${d.message ?? ""}`, d.email);
    return { status: "success" };
  } catch (err) {
    console.error("[booking] failed:", err);
    return { status: "error", message: "server_error" };
  }
}
