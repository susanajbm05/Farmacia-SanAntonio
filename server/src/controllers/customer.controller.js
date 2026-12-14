import bcrypt from 'bcryptjs';
import Customer from '../models/Customer.js';
import Sale from '../models/Sale.js';
import Payment from '../models/Payment.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const httpError = (status, message) => Object.assign(new Error(message), { status });
const round2 = (n) => Math.round(Number(n) * 100) / 100;

export async function listCustomers(req, res) {
  const filter = { active: true };
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { phone: rx }];
  }
  if (req.query.debtors === 'true') filter.balance = { $gt: 0 };

  const items = await Customer.find(filter).sort({ name: 1 }).limit(300);
  res.json(items);
}

// Cliente + historial de compras a crédito y abonos
export async function getCustomer(req, res) {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw httpError(404, 'Cliente no encontrado');

  const [sales, payments] = await Promise.all([
    Sale.find({ customer: customer._id, paymentType: 'credit', status: { $ne: 'voided' } }).sort({ createdAt: -1 }).limit(30),
    Payment.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(30),
  ]);
  res.json({ customer, sales, payments });
}

export async function createCustomer(req, res) {
  const { name, phone, creditLimit } = req.body;
  const customer = await Customer.create({ name, phone, creditLimit });
  res.status(201).json(customer);
}

// El saldo (balance) nunca se edita a mano: solo cambia con ventas a crédito y abonos
export async function updateCustomer(req, res) {
  const changes = {};
  for (const key of ['name', 'phone', 'creditLimit']) {
    if (req.body[key] !== undefined) changes[key] = req.body[key];
  }
  const customer = await Customer.findByIdAndUpdate(req.params.id, changes, {
    new: true,
    runValidators: true,
  });
  if (!customer) throw httpError(404, 'Cliente no encontrado');
  res.json(customer);
}

// Registrar un abono: reduce la deuda del cliente
export async function addPayment(req, res) {
  const amount = round2(req.body.amount);
  if (!(amount > 0)) throw httpError(400, 'El abono debe ser mayor que cero');

  const exists = await Customer.exists({ _id: req.params.id });
  if (!exists) throw httpError(404, 'Cliente no encontrado');

  // Descuento atómico: solo se aplica si el abono no supera la deuda actual
  const r = await Customer.updateOne(
    { _id: req.params.id, $expr: { $gte: [{ $round: ['$balance', 2] }, amount] } },
    [{ $set: { balance: { $round: [{ $subtract: ['$balance', amount] }, 2] } } }]
  );
  if (r.modifiedCount !== 1) throw httpError(409, 'El abono es mayor que la deuda actual del cliente');

  try {
    const payment = await Payment.create({
      customer: req.params.id,
      amount,
      receivedBy: req.user._id,
    });
    const customer = await Customer.findById(req.params.id);
    res.status(201).json({ payment, customer });
  } catch (err) {
    // Si no se pudo guardar el abono, devolvemos la deuda a como estaba
    await Customer.updateOne({ _id: req.params.id }, [
      { $set: { balance: { $round: [{ $add: ['$balance', amount] }, 2] } } },
    ]);
    throw err;
  }
}

export async function setPortalAccess(req, res) {
  const { email, password } = req.body || {};
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ||
      typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
    throw httpError(400, 'Ingresa un correo válido y una contraseña de al menos 10 caracteres y hasta 72 bytes');
  }

  const portalPassword = await bcrypt.hash(password, 12);
  const customer = await Customer.findOneAndUpdate(
    { _id: req.params.id, active: true },
    { $set: { portalEmail: normalized, portalPassword } }, { new: true },
  ).select('portalEmail');
  if (!customer) throw httpError(404, 'Cliente no encontrado');
  res.json(customer);
}
