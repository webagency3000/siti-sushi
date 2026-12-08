import "server-only";
import { redirect } from "next/navigation";
import { userDb } from "../server/supabase";

export type Role = "staff" | "manager" | "owner";
const RANK: Record<Role, number> = { staff: 1, manager: 2, owner: 3 };

export interface StaffSession {
  userId: string;
  email: string;
  role: Role;
  name: string;
}

/** Current staff member, or null. Verified with Supabase Auth on every call (not just the cookie). */
export async function currentStaff(): Promise<StaffSession | null> {
  const db = await userDb();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data } = await db.from("staff").select("role, display_name").eq("user_id", auth.user.id).maybeSingle();
  if (!data) return null;
  return { userId: auth.user.id, email: auth.user.email ?? "", role: data.role as Role, name: data.display_name || auth.user.email || "" };
}

export async function requireStaff(min: Role = "staff"): Promise<StaffSession> {
  const s = await currentStaff();
  if (!s) redirect("/admin/login");
  if (RANK[s.role] < RANK[min]) redirect("/admin?negato=1");
  return s;
}

export const hasRole = (s: StaffSession, min: Role) => RANK[s.role] >= RANK[min];
