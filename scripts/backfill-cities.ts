/**
 * One-off after towns became a fixed list (lib/cities.ts):  npm run db:backfill-cities
 *
 * For every shop without a cityKey, map the typed town ("kandy", " Kandy ", "මහනුවර")
 * to its key and normalise the English display name. Shops whose town can't be
 * matched are listed so an admin can fix them (the seller can also just pick a
 * town in Settings). Safe to re-run.  Add --dry to only report.
 */
import mongoose from "mongoose";
import { cityName, findCityKey } from "../lib/cities";
import { connectDB } from "../lib/db";
import { Stall } from "../models/Stall";

async function main() {
  const dry = process.argv.includes("--dry");
  await connectDB();
  const rows = await Stall.find({ $or: [{ cityKey: { $exists: false } }, { cityKey: null }, { cityKey: "" }] }, { slug: 1, city: 1 }).lean();
  let fixed = 0;
  const unknown: string[] = [];
  for (const s of rows) {
    const key = findCityKey(s.city);
    if (!key) {
      unknown.push(`${s.slug} (${s.city ?? "—"})`);
      continue;
    }
    if (!dry) await Stall.updateOne({ _id: s._id }, { $set: { cityKey: key, city: cityName(key, "en") } });
    fixed++;
  }
  console.log(`${rows.length} shop(s) without a town key · ${fixed} ${dry ? "would be " : ""}mapped · ${unknown.length} unknown`);
  for (const u of unknown) console.log("  unknown town:", u);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
