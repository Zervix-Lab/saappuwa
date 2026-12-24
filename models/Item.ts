import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { MAX_ITEM_IMAGES } from "../lib/constants";
import { SLUG_RE } from "../lib/slug";

const ItemSchema = new Schema(
  {
    stallId: { type: Schema.Types.ObjectId, ref: "Stall", required: true },
    slug: { type: String, required: true, lowercase: true, trim: true, match: SLUG_RE },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "Price must be a whole number of rupees" },
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (a: string[]) => a.length <= MAX_ITEM_IMAGES,
        message: "Too many images",
      },
    },
    inStock: { type: Boolean, default: true },
    sort: { type: Number, default: 0 },
    attrs: { type: Map, of: String, default: {} },
  },
  { timestamps: true, versionKey: false },
);

ItemSchema.index({ stallId: 1, slug: 1 }, { unique: true }); // slug unique per stall
ItemSchema.index({ stallId: 1, sort: 1 }); // ordered item grid

export type ItemDoc = InferSchemaType<typeof ItemSchema>;
export const Item: Model<ItemDoc> = (models.Item as Model<ItemDoc>) ?? model<ItemDoc>("Item", ItemSchema);
