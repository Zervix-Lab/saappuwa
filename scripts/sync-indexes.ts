/**
 * Create/update every collection's indexes.  npm run db:indexes
 *
 * Production connections skip auto-indexing (lib/db.ts), so run this once
 * after deploying a change to any model's indexes.
 */
import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import { AuditLog } from "../models/AuditLog";
import { Click } from "../models/Click";
import { EmailOtp } from "../models/EmailOtp";
import { Item } from "../models/Item";
import { Payment } from "../models/Payment";
import { Plan } from "../models/Plan";
import { RateLimit } from "../models/RateLimit";
import { Setting } from "../models/Setting";
import { Stall } from "../models/Stall";
import { User } from "../models/User";

async function main() {
  await connectDB();
  for (const m of [User, Stall, Item, Plan, Payment, Setting, Click, AuditLog, RateLimit, EmailOtp] as mongoose.Model<unknown>[]) {
    const dropped = await m.syncIndexes();
    const names = (await m.listIndexes()).map((i) => i.name).join(", ");
    console.log(`${m.modelName.padEnd(9)} ${names}${dropped.length ? `  (dropped: ${dropped.join(", ")})` : ""}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
