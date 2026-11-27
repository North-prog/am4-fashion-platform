import { z } from "zod";

const name = z.string().trim().min(2, "name_short").max(120, "too_long");
const email = z.string().trim().toLowerCase().email("email_invalid").max(200, "too_long");
const optional = (max: number) => z.string().trim().max(max, "too_long").optional().transform((v) => v || undefined);

export const contactSchema = z.object({
  kind: z.enum(["general", "custom_order", "international", "press"]),
  name,
  email,
  phone: optional(40),
  country: optional(80),
  subject: optional(160),
  message: z.string().trim().min(10, "message_short").max(5000, "too_long"),
  consent: z.literal("on", { error: "consent_required" }),
});

export const newsletterSchema = z.object({ email });

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date_invalid");

export const bookingSchema = z.object({
  appointmentType: z.enum(["consultation", "measurement", "fitting"]),
  mode: z.enum(["studio", "video"]),
  name,
  email,
  phone: optional(40),
  country: optional(80),
  date1: isoDate,
  date2: z.union([isoDate, z.literal("")]).optional().transform((v) => v || undefined),
  timeOfDay: z.enum(["morning", "afternoon", "evening", "any"]),
  message: optional(3000),
  consent: z.literal("on", { error: "consent_required" }),
}).refine((v) => v.date1 >= new Date().toISOString().slice(0, 10), { path: ["date1"], message: "date_past" });

export type FieldErrors = Record<string, string>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
