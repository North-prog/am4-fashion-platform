import { describe, expect, it } from "vitest";
import { bookingSchema, contactSchema, newsletterSchema, toFieldErrors } from "@/server/validation/forms";

const future = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);

describe("contact form validation", () => {
  const valid = { kind: "custom_order", name: "Sara M", email: "SARA@Example.com ", message: "A linen dress for June, please.", consent: "on" };
  it("accepts a valid enquiry and normalises email", () => {
    const r = contactSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("sara@example.com");
  });
  it("reports one error code per field", () => {
    const r = contactSchema.safeParse({ kind: "general", name: "a", email: "nope", message: "hi" });
    expect(r.success).toBe(false);
    expect(toFieldErrors(r.error!)).toMatchObject({ name: "name_short", email: "email_invalid", message: "message_short", consent: "consent_required" });
  });
  it("rejects unknown enquiry kinds", () => {
    expect(contactSchema.safeParse({ ...valid, kind: "admin" }).success).toBe(false);
  });
});

describe("booking validation", () => {
  const valid = { appointmentType: "measurement", mode: "video", name: "Daniel K", email: "d@example.com", date1: future, date2: "", timeOfDay: "any", consent: "on" };
  it("accepts a future date and drops an empty alternative", () => {
    const r = bookingSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.data?.date2).toBeUndefined();
  });
  it("rejects past dates", () => {
    const r = bookingSchema.safeParse({ ...valid, date1: "2020-01-01" });
    expect(r.success).toBe(false);
    expect(toFieldErrors(r.error!).date1).toBe("date_past");
  });
});

describe("newsletter validation", () => {
  it("requires a valid email", () => {
    expect(newsletterSchema.safeParse({ email: "x" }).success).toBe(false);
    expect(newsletterSchema.safeParse({ email: "a@b.co" }).success).toBe(true);
  });
});
