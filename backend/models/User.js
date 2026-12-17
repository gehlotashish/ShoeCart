import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    productId: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    price: { type: Number, required: true },
    oldPrice: { type: Number, default: 0 },
    image: { type: String, default: '' },
    size: { type: Number, required: true },
    color: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Home', trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    pincode: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '', trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    cart: { type: [cartItemSchema], default: [] },
    wishlist: { type: [String], default: [] },
    addresses: { type: [addressSchema], default: [] },
    resetTokenHash: { type: String, default: null },
    resetTokenExpires: { type: Date, default: null },
  },
  { timestamps: true, collection: 'shoekart_users' }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone,
    role: this.role,
    addresses: this.addresses || [],
  };
};

export default mongoose.model('User', userSchema);
