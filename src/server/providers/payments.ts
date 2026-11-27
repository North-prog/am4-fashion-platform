import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { Localized } from "@/lib/types";

/**
 * Payment provider architecture.
 *
 * Implemented: "manual" (bank transfer / card-to-card / cash at the atelier). The customer sends a
 * reference and optional proof, staff confirm it in the admin, and only then is the amount counted.
 *
 * Planned (interface only, NOT active): online card checkout providers such as Stripe, PayPal or
 * Iranian gateways (Zarinpal, IDPay). Each would implement `OnlinePaymentProvider` and confirm
 * payments from a signed webhook, never from the browser. None is enabled because no credentials
 * exist for this deployment.
 */
export interface OnlinePaymentProvider {
  id: string;
  /** Creates a hosted checkout session and returns the URL to redirect the customer to. */
  createCheckout(input: { orderId: string; amount: number; currency: string; successUrl: string; cancelUrl: string }): Promise<{ url: string; providerRef: string }>;
  /** Verifies a webhook request signature and returns the confirmed payment, or null. */
  verifyWebhook(request: Request): Promise<{ orderId: string; amount: number; providerRef: string } | null>;
}

/** No online provider is configured; kept as an explicit, honest registry. */
export function getOnlineProvider(): OnlinePaymentProvider | null {
  return null;
}

export type ManualPaymentConfig = {
  enabled: boolean;
  /** Shown to customers on the payment step, e.g. bank name, IBAN / card number, account holder. */
  instructions: Localized;
};

const EMPTY: ManualPaymentConfig = { enabled: true, instructions: { en: "", fa: "" } };

export async function getManualPaymentConfig(): Promise<ManualPaymentConfig> {
  const db = await getDb();
  const row = await db.query.appConfig.findFirst({ where: eq(schema.appConfig.key, "payments") });
  return { ...EMPTY, ...((row?.data as Partial<ManualPaymentConfig> | undefined) ?? {}) };
}
