import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
  guest: {
    name: { type: String, trim: true, maxlength: 90 },
    phone: { type: String, trim: true, maxlength: 25 },
  },
  requestId: { type: String, required: true, select: false },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    qty: { type: Number, min: 1, required: true },
    unitPrice: { type: Number, min: 0, required: true },
  }],
  total: { type: Number, min: 0, required: true },
  status: { type: String, enum: ['pending', 'ready', 'collected', 'cancelled'], default: 'pending' },
}, { timestamps: true });

orderSchema.index({ customer: 1, requestId: 1 }, { unique: true });
orderSchema.index({ createdAt: -1 });

export default mongoose.model('Order', orderSchema);
