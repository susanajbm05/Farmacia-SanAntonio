import 'dotenv/config';
import mongoose from 'mongoose';
import Product from './models/Product.js';
import Customer from './models/Customer.js';
import Sale from './models/Sale.js';
import Payment from './models/Payment.js';
import User from './models/User.js';

await mongoose.connect(process.env.MONGO_URI);

if ((await Product.countDocuments()) > 0) {
  console.log('Ya hay productos en la base de datos: no se agregaron datos de prueba.');
  await mongoose.disconnect();
  process.exit(0);
}

const DAY = 86400000;
const inDays = (n) => new Date(Date.now() + n * DAY);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const round2 = (n) => Math.round(n * 100) / 100;
const seller = await User.findOne({ role: 'admin' });
const walkIns = ['Juan Pérez', 'María López', 'José Hernández', 'Sandra Flores', 'Luis Martínez', 'Karla Reyes'];

// Los últimos 3 productos nunca se venden (para que aparezcan en "menos vendidos")
const products = await Product.insertMany([
  { name: 'Paracetamol 500 mg', activeIngredient: 'Paracetamol', category: 'Analgésicos', price: 3.5, stock: 150, minStock: 20, batch: 'PA-2301', expiresAt: inDays(400) },
  { name: 'Ibuprofeno 400 mg', activeIngredient: 'Ibuprofeno', category: 'Analgésicos', price: 5, stock: 120, minStock: 20, batch: 'IB-2210', expiresAt: inDays(300) },
  { name: 'Suero oral', activeIngredient: 'Sales de rehidratación', category: 'Primeros auxilios', price: 2.25, stock: 90, minStock: 15, batch: 'SO-118', expiresAt: inDays(250) },
  { name: 'Loratadina 10 mg', activeIngredient: 'Loratadina', category: 'Alergias', price: 4.2, stock: 80, minStock: 15, batch: 'LO-77', expiresAt: inDays(500) },
  { name: 'Omeprazol 20 mg', activeIngredient: 'Omeprazol', category: 'Estómago', price: 6.8, stock: 70, minStock: 15, batch: 'OM-305', expiresAt: inDays(45) },
  { name: 'Amoxicilina 500 mg', activeIngredient: 'Amoxicilina', category: 'Antibióticos', price: 9.5, stock: 60, minStock: 15, batch: 'AM-901', expiresAt: inDays(380), requiresPrescription: true },
  { name: 'Vitamina C 1 g', activeIngredient: 'Ácido ascórbico', category: 'Vitaminas y suplementos', price: 7.9, stock: 55, minStock: 10, batch: 'VC-42', expiresAt: inDays(600) },
  { name: 'Jarabe para la tos', activeIngredient: 'Dextrometorfano', category: 'Resfriado y tos', price: 8.75, stock: 40, minStock: 10, batch: 'JT-19', expiresAt: inDays(200) },
  { name: 'Alcohol 70%', activeIngredient: 'Etanol', category: 'Primeros auxilios', price: 3, stock: 6, minStock: 10, batch: 'AL-66', expiresAt: inDays(700) },
  { name: 'Diclofenaco gel', activeIngredient: 'Diclofenaco', category: 'Analgésicos', price: 11.5, stock: 30, minStock: 8, batch: 'DG-12', expiresAt: inDays(-10) },
  { name: 'Termómetro digital', activeIngredient: '', category: 'Equipos médicos', price: 14, stock: 12, minStock: 4 },
  { name: 'Crema hidratante', activeIngredient: '', category: 'Cuidado personal', price: 12.4, stock: 25, minStock: 5, expiresAt: inDays(800) },
  { name: 'Vitamina D3', activeIngredient: 'Colecalciferol', category: 'Vitaminas y suplementos', price: 16, stock: 18, minStock: 5, expiresAt: inDays(550) },
]);

const customers = await Customer.insertMany([
  { name: 'Ana Martínez', phone: '5550-0101', creditLimit: 300 },
  { name: 'Carlos Pérez', phone: '5550-0202', creditLimit: 150 },
  { name: 'Rosa Gómez', phone: '5550-0303', creditLimit: 500 },
]);

// ---- Ventas de los últimos 30 días ----
const sellable = products.slice(0, products.length - 3);
const weights = sellable.map((_, i) => (sellable.length - i) ** 2);
const weightSum = weights.reduce((a, b) => a + b, 0);
const pick = () => {
  let r = Math.random() * weightSum;
  for (let i = 0; i < sellable.length; i++) {
    r -= weights[i];
    if (r <= 0) return sellable[i];
  }
  return sellable[0];
};

const stockLeft = new Map(products.map((p) => [String(p._id), p.stock]));
const balances = new Map(customers.map((c) => [String(c._id), 0]));
const saleDocs = [];

for (let n = 0; n < 70; n++) {
  const when = new Date();
  when.setDate(when.getDate() - rnd(0, 29));
  when.setHours(rnd(8, 19), rnd(0, 59), 0, 0);
  if (when > new Date()) when.setTime(Date.now());

  const lines = [];
  for (let k = rnd(1, 3); k > 0; k--) {
    const p = pick();
    if (lines.some((l) => String(l.product) === String(p._id))) continue;
    const qty = rnd(1, 3);
    if (stockLeft.get(String(p._id)) < qty) continue;
    lines.push({ product: p._id, name: p.name, qty, unitPrice: p.price });
  }
  if (!lines.length) continue;

  const total = round2(lines.reduce((s, l) => s + l.qty * l.unitPrice, 0));
  let paymentType = 'cash';
  let customer;
  if (Math.random() < 0.25) {
    const c = customers[rnd(0, customers.length - 1)];
    if (balances.get(String(c._id)) + total <= c.creditLimit) {
      paymentType = 'credit';
      customer = c._id;
      balances.set(String(c._id), round2(balances.get(String(c._id)) + total));
    }
  }

  lines.forEach((l) => stockLeft.set(String(l.product), stockLeft.get(String(l.product)) - l.qty));
  saleDocs.push({
    _id: new mongoose.Types.ObjectId(),
    items: lines,
    total,
    paymentType,
    customer,
    customerName: paymentType === 'cash' && Math.random() < 0.7 ? walkIns[rnd(0, walkIns.length - 1)] : '',
    seller: seller?._id,
    status: 'completed',
    voidReason: '',
    createdAt: when,
    updatedAt: when,
    __v: 0,
  });
}

await Sale.collection.insertMany(saleDocs);

// ---- Un abono por cada cliente con deuda ----
const paymentDocs = [];
for (const c of customers) {
  const debt = balances.get(String(c._id));
  if (debt > 0) {
    const amount = round2(debt * 0.4);
    balances.set(String(c._id), round2(debt - amount));
    const when = new Date(Date.now() - rnd(0, 5) * DAY);
    paymentDocs.push({
      _id: new mongoose.Types.ObjectId(),
      customer: c._id,
      amount,
      receivedBy: seller?._id,
      createdAt: when,
      updatedAt: when,
      __v: 0,
    });
  }
}
if (paymentDocs.length) await Payment.collection.insertMany(paymentDocs);

for (const [id, stock] of stockLeft) await Product.updateOne({ _id: id }, { stock });
for (const [id, balance] of balances) await Customer.updateOne({ _id: id }, { balance });

console.log(
  `Datos de prueba listos: ${products.length} productos, ${customers.length} clientes, ` +
    `${saleDocs.length} ventas y ${paymentDocs.length} abonos.`
);
await mongoose.disconnect();
