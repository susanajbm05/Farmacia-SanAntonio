import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    activeIngredient: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'General' },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    minStock: { type: Number, min: 0, default: 5 },
    batch: { type: String, trim: true, default: '' },
    expiresAt: { type: Date },
    requiresPrescription: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 600, default: '' },

    // Foto: se guarda en la base de datos y no viaja en los listados (select: false)
    imageData: { type: Buffer, select: false },
    imageType: { type: String, select: false },
    imageUpdatedAt: { type: Date },
    active: { type: Boolean, default: true },

    // Datos adicionales del inventario inicial
    inventoryNumber: { type: Number },
    inventorySource: { type: String, trim: true, default: '' },
    stockUnit: { type: String, trim: true, default: '' },
    inventoryNote: { type: String, trim: true, default: '' },
    originalExpiration: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', activeIngredient: 'text' });

export default mongoose.model('Product', productSchema);


