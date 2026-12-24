import { Schema, model, models, type Model } from "mongoose";

/** Key/value settings. `bank` = { bankName, branch, accountName, accountNumber } (super admin only). */
export type BankDetails = { bankName: string; branch: string; accountName: string; accountNumber: string };
export type SettingDoc = { key: string; value: unknown; updatedAt?: Date };

const SettingSchema = new Schema<SettingDoc>(
  {
    key: { type: String, required: true, trim: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: { createdAt: false, updatedAt: true }, versionKey: false, minimize: false },
);

SettingSchema.index({ key: 1 }, { unique: true });

export const Setting: Model<SettingDoc> = (models.Setting as Model<SettingDoc>) ?? model<SettingDoc>("Setting", SettingSchema);
