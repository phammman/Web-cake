import mongoose from "mongoose";

const pricedOptionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  price: { type: Number, required: true, min: 0, default: 0 },
  sizePrices: {
    type: [new mongoose.Schema({
      size: { type: String, required: true, trim: true, maxlength: 100 },
      price: { type: Number, required: true, min: 0, default: 0 }
    }, { _id: false })],
    default: undefined
  }
}, { _id: false });

const quantityOptionSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  quantity: { type: Number, required: true, min: 1, max: 1000, default: 1 },
  price: { type: Number, required: true, min: 0, default: 0 }
}, { _id: false });

const cakeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  ingredients: { type: String, default: "", trim: true, maxlength: 1000 },
  description: { type: String, default: "", trim: true },
  basePrice: { type: Number, min: 0, default: 0 },
  cakeBases: { type: [pricedOptionSchema], default: [] },
  creamTypes: { type: [pricedOptionSchema], default: [] },
  decorationStyles: { type: [pricedOptionSchema], default: [] },
  sizes: { type: [pricedOptionSchema], default: [] },
  heights: { type: [pricedOptionSchema], default: [] },
  accessories: { type: [pricedOptionSchema], default: [] },
  quantityOptions: { type: [quantityOptionSchema], default: [] },
  imageUrl: { type: String, required: true, trim: true, maxlength: 2048 },
  imagePublicId: { type: String, default: "" },
  imageAlt: { type: String, default: "" },
  aspect: { type: String, enum: ["landscape", "portrait", "square"], default: "landscape" },
  column: { type: Number, min: 1, max: 3, default: 1 },
  createdAt: { type: Date, default: Date.now }
}, { versionKey: false });

cakeSchema.index({ category: 1, name: 1 });

export default mongoose.models.Cake || mongoose.model("Cake", cakeSchema);
