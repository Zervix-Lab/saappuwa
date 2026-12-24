import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { CLICK_TTL_DAYS } from "../lib/constants";

/**
 * One row per WhatsApp button click: `itemId` set = "Order on WhatsApp" on an item,
 * no `itemId` = the shop's "Chat on WhatsApp" button. Auto-deleted after 90 days (TTL).
 */
const ClickSchema = new Schema(
  {
    itemId: { type: Schema.Types.ObjectId, ref: "Item" },
    stallId: { type: Schema.Types.ObjectId, ref: "Stall", required: true },
    createdAt: { type: Date, default: () => new Date(), expires: CLICK_TTL_DAYS * 24 * 60 * 60 },
  },
  { versionKey: false },
);

ClickSchema.index({ stallId: 1, createdAt: -1 }); // seller stats (last 7/30 days)

export type ClickDoc = InferSchemaType<typeof ClickSchema>;
export const Click: Model<ClickDoc> = (models.Click as Model<ClickDoc>) ?? model<ClickDoc>("Click", ClickSchema);
