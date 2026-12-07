import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews: { type: Number, default: 0, min: 0 },
    reviewsList: { type: [reviewSchema], default: [] },
    description: { type: String, default: '' },
    colors: [{ type: String }],
    colorImages: { type: mongoose.Schema.Types.Mixed, default: null },
    sizes: [{ type: Number }],
    images: [{ type: String }],
    model3d: { type: String, default: null },
    stock: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
    newArrival: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'shoekart_products' }
);

export default mongoose.model('Product', productSchema);
