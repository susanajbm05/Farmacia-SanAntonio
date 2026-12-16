import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    creditLimit: { type: Number, min: 0, default: 0 },
    balance: { type: Number, min: 0, default: 0 }, // deuda actual
    portalEmail: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    portalPassword: { type: String, select: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Customer', customerSchema);
