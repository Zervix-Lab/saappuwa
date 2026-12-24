/**
 * Set the bank account sellers pay into.  npm run seed:bank
 *
 * Reads BANK_NAME, BANK_BRANCH, BANK_ACCOUNT_NAME, BANK_ACCOUNT_NUMBER.
 * Only inserts when no bank details exist yet, so it never overwrites what the
 * super admin later sets in /admin (Phase 5). Use --force to replace them.
 */
import mongoose from "mongoose";
import { connectDB } from "../lib/db";
import { Setting, type BankDetails } from "../models/Setting";

async function main() {
  const bank: BankDetails = {
    bankName: process.env.BANK_NAME?.trim() ?? "",
    branch: process.env.BANK_BRANCH?.trim() ?? "",
    accountName: process.env.BANK_ACCOUNT_NAME?.trim() ?? "",
    accountNumber: process.env.BANK_ACCOUNT_NUMBER?.trim() ?? "",
  };
  if (!bank.bankName || !bank.accountName || !bank.accountNumber) {
    console.error("Set BANK_NAME, BANK_ACCOUNT_NAME and BANK_ACCOUNT_NUMBER (BANK_BRANCH optional) in .env.local");
    process.exitCode = 1;
    return;
  }
  await connectDB();
  await Setting.syncIndexes();
  const force = process.argv.includes("--force");
  const res = force
    ? await Setting.updateOne({ key: "bank" }, { $set: { value: bank } }, { upsert: true })
    : await Setting.updateOne({ key: "bank" }, { $setOnInsert: { value: bank } }, { upsert: true });
  const saved = await Setting.findOne({ key: "bank" }).lean();
  console.log(res.upsertedCount ? "created" : force ? "replaced" : "kept existing (use --force to replace)", saved?.value);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
