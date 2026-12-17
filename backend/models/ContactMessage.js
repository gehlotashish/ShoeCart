import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['New', 'Reviewed'], default: 'New' },
  },
  { timestamps: true, collection: 'shoekart_contact_messages' }
);

export default mongoose.model('ContactMessage', contactMessageSchema);
