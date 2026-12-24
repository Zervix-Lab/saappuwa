import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const int = { validator: Number.isInteger, message: "Must be a whole number" };

const PlanSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    priceLKR: { type: Number, required: true, min: 0, validate: int },
    durationDays: { type: Number, required: true, min: 1, validate: int },
    maxItems: { type: Number, required: true, min: 1, validate: int },
    features: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    sort: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false },
);

PlanSchema.index({ name: 1 }, { unique: true });
PlanSchema.index({ isActive: 1, sort: 1 });

export type PlanDoc = InferSchemaType<typeof PlanSchema>;
export const Plan: Model<PlanDoc> = (models.Plan as Model<PlanDoc>) ?? model<PlanDoc>("Plan", PlanSchema);
