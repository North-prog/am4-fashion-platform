import { z } from "zod";

const email = z.string().trim().toLowerCase().email("email_invalid").max(200, "too_long");
const password = z.string().min(8, "password_short").max(200, "too_long");
const name = z.string().trim().min(2, "name_short").max(120, "too_long");
const opt = (max: number) => z.string().trim().max(max, "too_long").optional().transform((v) => v || undefined);

export const registerSchema = z.object({ name, email, password, locale: z.enum(["en", "fa"]).default("en"), consent: z.literal("on", { error: "consent_required" }) });
export const loginSchema = z.object({ email, password: z.string().min(1, "password_required").max(200) });
export const profileSchema = z.object({ name, phone: opt(40), country: opt(80), locale: z.enum(["en", "fa"]) });
export const passwordSchema = z.object({ current: z.string().min(1, "password_required"), next: password });

export const measurementProfileSchema = z.object({
  id: z.string().max(64).optional().transform((v) => v || undefined),
  name: z.string().trim().min(1, "required").max(80, "too_long"),
  unitSystem: z.enum(["metric", "imperial"]),
  notes: opt(1000),
});

export const reviewSchema = z.object({
  orderId: z.string().min(1).max(64),
  rating: z.coerce.number().int().min(1, "rating_required").max(5),
  title: opt(120),
  body: z.string().trim().min(10, "message_short").max(3000, "too_long"),
});

export const messageSchema = z.object({ orderId: z.string().min(1).max(64), body: z.string().trim().min(1, "required").max(4000, "too_long") });

export const paymentSchema = z.object({
  orderId: z.string().min(1).max(64),
  reference: z.string().trim().min(3, "reference_required").max(200, "too_long"),
});

export const addressSchema = z.object({
  name: z.string().trim().min(2, "name_short").max(120),
  line1: z.string().trim().min(3, "required").max(200),
  line2: opt(200),
  city: z.string().trim().min(2, "required").max(100),
  region: opt(100),
  postalCode: opt(30),
  country: z.string().trim().min(2, "required").max(80),
  phone: opt(40),
});
