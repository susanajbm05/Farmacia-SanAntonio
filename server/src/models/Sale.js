import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema(
  {
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true }, // copia del nombre al momento de la venta
        qty: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
      },
    ],
    total: { type: Number, required: true, min: 0 },
    paymentType: { type: String, enum: ['cash', 'credit'], default: 'cash' },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    customerName: { type: String, trim: true, maxlength: 120, default: '' }, // quien compró al contado
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['completed', 'voided'], default: 'completed' },
    voidedAt: { type: Date },
    voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    voidReason: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

saleSchema.index({ createdAt: -1 });

export default mongoose.model('Sale', saleSchema);
