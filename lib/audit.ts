import type { ClientSession } from "mongoose";
import { AuditLog } from "@/models/AuditLog";
import type { Actor } from "./permissions";

type AuditEntry = {
  action: string; // e.g. "payment.approve", "stall.suspend", "plan.update"
  targetType: string; // e.g. "Payment", "Stall", "Plan", "User", "Setting"
  targetId: string;
  meta?: Record<string, unknown>;
};

/** Record an admin action. Pass the Mongo session to include it in a transaction. */
export async function audit(actor: Actor | null, entry: AuditEntry, session?: ClientSession) {
  await AuditLog.create([{ actorId: actor?.id ?? null, ...entry, meta: entry.meta ?? {} }], session ? { session } : {});
}
