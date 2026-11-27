import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser, isAdmin, isStaff } from "@/server/auth/session";

/** Page guards for the admin area (the layout already redirects signed-out visitors). */
export async function staffPage() {
  const u = await getCurrentUser();
  if (!u || !isStaff(u)) notFound();
  return u;
}
export async function adminPage() {
  const u = await getCurrentUser();
  if (!u || !isAdmin(u)) notFound();
  return u;
}
