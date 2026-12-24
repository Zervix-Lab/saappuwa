/**
 * Seed the default plans.  npm run seed:plans
 *
 * Three MONTHLY packages: Starter Rs 2,000 · Standard Rs 3,000 · Pro Rs 5,000.
 * Idempotent: a plan is only inserted if no plan with that name exists, so
 * prices a super admin has edited later are never overwritten. Change them in
 * /admin/plans (super admin).
 *
 *   npm run seed:plans -- --update-prices
 *     also sets the price of the three plans above to these defaults (use it once, when
 *     the defaults change). Names, items and features of existing plans stay as they are.
 *
 *   npm run seed:plans -- --deactivate-others
 *     also switches off every other plan (e.g. the old Monthly/Quarterly/Yearly),
 *     so sellers only see these three. Nothing is deleted: payments keep their plan.
 */
import mongoose from "mongoose";
import { DEFAULT_PLANS } from "../lib/constants";
import { connectDB } from "../lib/db";
import { Plan } from "../models/Plan";



async function main() {
  await connectDB();
  await Plan.syncIndexes();
  for (const plan of DEFAULT_PLANS) {
    const res = await Plan.updateOne({ name: plan.name }, { $setOnInsert: { ...plan, features: [...plan.features], isActive: true } }, { upsert: true });
    console.log(`${res.upsertedCount ? "created " : "kept    "} ${plan.name}`);
  }
  if (process.argv.includes("--update-prices")) {
    for (const plan of DEFAULT_PLANS) {
      const res = await Plan.updateOne({ name: plan.name }, { $set: { priceLKR: plan.priceLKR } });
      console.log(`price    ${plan.name} -> Rs ${plan.priceLKR}${res.modifiedCount ? "" : " (already)"}`);
    }
  }
  if (process.argv.includes("--deactivate-others")) {
    const res = await Plan.updateMany({ name: { $nin: DEFAULT_PLANS.map((p) => p.name) }, isActive: true }, { $set: { isActive: false } });
    console.log(`deactivated ${res.modifiedCount} other plan(s)`);
  }
  const all = await Plan.find().sort({ sort: 1 }).lean();
  console.table(all.map((p) => ({ name: p.name, priceLKR: p.priceLKR, days: p.durationDays, maxItems: p.maxItems, active: p.isActive })));
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
