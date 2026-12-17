import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    productId: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    price: { type: Number, required: true },
    image: { type: String, default: '' },
    size: { type: Number, required: true },
    color: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customer: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
    },
    address: { type: String, required: true },
    payment: { type: String, enum: ['COD', 'UPI', 'Card'], default: 'COD' },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Refunded', 'COD'],
      default: 'COD',
    },
    paymentDetails: {
      razorpayOrderId: { type: String, default: '' },
      razorpayPaymentId: { type: String, default: '' },
      mode: { type: String, default: 'cod' },
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true },
    promoCode: { type: String, default: '' },
    promoDiscount: { type: Number, default: 0 },
    deliveryCharge: { type: Number, required: true },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Confirmed',
    },
  },
  { timestamps: true, collection: 'shoekart_orders' }
);

export default mongoose.model('Order', orderSchema);
