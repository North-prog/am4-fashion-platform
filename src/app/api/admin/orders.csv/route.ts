import { getCurrentUser, isStaff } from "@/server/auth/session";
import { listOrdersAdmin } from "@/server/services/admin";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Quote every cell and neutralise spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !isStaff(user)) return new Response("Not found", { status: 404 });
  const status = new URL(req.url).searchParams.get("status") || undefined;
  const rows = await listOrdersAdmin({ status, limit: 5000 });
  const header = ["number", "created", "status", "customer", "email", "design", "currency", "estimate", "quoted", "paid", "discount_code", "rush"];
  const lines = rows.map(({ order: o, customer }) => [o.number, o.createdAt.toISOString(), o.statusKey, customer.name, customer.email, o.design.modelName.en,
    o.currency, (o.estimate.total / 100).toFixed(2), o.quotedTotal != null ? (o.quotedTotal / 100).toFixed(2) : "", (o.amountPaid / 100).toFixed(2), o.discountCode ?? "", o.rush ? "yes" : "no"].map(cell).join(","));
  return new Response([header.join(","), ...lines].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
