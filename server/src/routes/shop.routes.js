import { Router } from 'express';
import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import Payment from '../models/Payment.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler as h } from '../middleware/error.js';

const customerAudience = 'farmacia-cliente';
const objectId = /^[a-f0-9]{24}$/i;
const router = Router();
const money = (value) => Math.round(value * 100) / 100;
const invalidLogin = { message: 'Correo o contraseña incorrectos' };

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

function credentialVersion(hash) {
  return createHash('sha256').update(hash).digest('hex');
}

async function customerOnly(req, res, next) {
  let session;
  try {
    session = jwt.verify((req.headers.authorization || '').replace(/^Bearer /, ''),
      process.env.JWT_SECRET, { audience: customerAudience, algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Inicia sesión para continuar' });
  }

  const customer = await Customer.findOne({ _id: session.id, active: true }).select('+portalPassword');
  if (!customer?.portalPassword || session.version !== credentialVersion(customer.portalPassword)) {
    return res.status(401).json({ message: 'Inicia sesión para continuar' });
  }
  req.customer = customer;
  next();
}

function internationalPhone(value) {
  if (typeof value !== 'string' || !/^[+\d(). -]{8,25}$/.test(value.trim())) return '';
  const digits = value.replace(/\D/g, '');
  if (digits.length === 8) return '504' + digits;
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : '';
}

function beginSession(res, customer, status = 200) {
  const token = jwt.sign(
    { id: customer.id, version: credentialVersion(customer.portalPassword) },
    process.env.JWT_SECRET,
    { audience: customerAudience, expiresIn: '8h' },
  );
  return res.status(status).json({ token, name: customer.name });
}

router.post('/register', h(async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  const customerName = typeof name === 'string' ? name.trim() : '';
  const portalEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const contactPhone = internationalPhone(phone);

  if (customerName.length < 2 || customerName.length > 90 || !contactPhone ||
      portalEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(portalEmail) ||
      typeof password !== 'string' || password.length < 10 ||
      Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({
      message: 'Completa tu nombre, correo, teléfono y una contraseña de al menos 10 caracteres.',
    });
  }

  const alreadyRegistered = () => res.status(409).json({
    message: 'Ese correo ya está registrado. Puedes iniciar sesión.',
  });
  if (await Customer.exists({ portalEmail })) return alreadyRegistered();

  try {
    const customer = await Customer.create({
      name: customerName,
      portalEmail,
      phone: contactPhone,
      portalPassword: await bcrypt.hash(password, 12),
    });
    return beginSession(res, customer, 201);
  } catch (error) {
    if (error.code === 11000) return alreadyRegistered();
    throw error;
  }
}));

router.post('/login', h(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' ||
      email.length > 254 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json(invalidLogin);
  }

  const customer = await Customer.findOne({
    portalEmail: email.trim().toLowerCase(), active: true,
  }).select('+portalPassword');
  if (!customer?.portalPassword || !await bcrypt.compare(password, customer.portalPassword)) {
    return res.status(401).json(invalidLogin);
  }

  return beginSession(res, customer);
}));

router.get('/account', h(customerOnly), h(async (req, res) => {
  const { _id, name, balance } = req.customer;
  const [orders, sales, payments] = await Promise.all([
    Order.find({ customer: _id }).select('items total status createdAt').sort({ createdAt: -1 }).limit(30),
    Sale.find({ customer: _id, status: { $ne: 'voided' } }).select('items total paymentType createdAt')
      .sort({ createdAt: -1 }).limit(30),
    Payment.find({ customer: _id }).select('amount createdAt').sort({ createdAt: -1 }).limit(30),
  ]);
  res.json({ name, balance, orders, sales, payments });
}));

async function submitOrder(req, res, guest) {
  const { lines, requestId } = req.body || {};
  const validId = typeof requestId === 'string' && /^[a-z0-9-]{16,64}$/i.test(requestId);
  if (!validId || !Array.isArray(lines) || !lines.length || lines.length > 30 ||
      lines.some((line) => typeof line?.id !== 'string' || !objectId.test(line.id) ||
        !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 99)) {
    return res.status(400).json({ message: 'Revisa los productos y cantidades del carrito' });
  }
  const quantities = new Map(lines.map((line) => [line.id.toLowerCase(), line.qty]));
  if (quantities.size !== lines.length) {
    return res.status(400).json({ message: 'El carrito contiene productos duplicados' });
  }

  const filter = { customer: guest ? null : req.customer._id, requestId };
  const fields = guest ? 'total status createdAt' : 'items total status createdAt';
  const existing = await Order.findOne(filter).select(fields);
  if (existing) return res.json(existing);

  const products = await Product.find({ _id: { $in: [...quantities.keys()] }, active: true });
  if (products.length !== quantities.size ||
      products.some((p) => p.requiresPrescription || p.stock < quantities.get(p.id))) {
    return res.status(409).json({ message: 'Cambió la disponibilidad de un producto. Revisa el carrito antes de enviarlo.' });
  }

  const items = products.map((p) => ({
    product: p._id, name: p.name, qty: quantities.get(p.id), unitPrice: p.price,
  }));
  const total = money(items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0));
  if (req.body.expectedTotal !== total) {
    return res.status(409).json({ message: 'El precio cambió. Elimina el producto y agrégalo otra vez desde el catálogo.' });
  }

  try {
    const order = await Order.create({ ...filter, guest, items, total });
    const receipt = { _id: order._id, total, status: order.status };
    return res.status(201).json(guest ? receipt : { ...receipt, items });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const order = await Order.findOne(filter).select(fields);
    if (!order) throw error;
    return res.json(order);
  }
}

router.post('/orders', h(customerOnly), h((req, res) => submitOrder(req, res)));

router.post('/guest-orders', h(async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const phone = internationalPhone(req.body?.phone);
  if (name.length < 2 || name.length > 90 || !phone) {
    return res.status(400).json({ message: 'Ingresa tu nombre y un teléfono válido para el retiro.' });
  }
  return submitOrder(req, res, { name, phone });
}));

const nextStatuses = { ready: ['pending'], collected: ['ready'], cancelled: ['pending', 'ready'] };

export const staffOrders = Router();
staffOrders.use(protect);
staffOrders.get('/', h(async (_req, res) => {
  res.json(await Order.find().populate('customer', 'name phone').sort({ createdAt: -1 }).limit(100));
}));
staffOrders.patch('/:id', h(async (req, res) => {
  const { status } = req.body || {};
  if (!Object.hasOwn(nextStatuses, status) || !objectId.test(req.params.id)) {
    return res.status(400).json({ message: 'Estado de pedido inválido' });
  }
  const filter = { _id: req.params.id, status: { $in: nextStatuses[status] } };
  const order = await Order.findOneAndUpdate(filter, { $set: { status } }, { new: true });
  if (!order) return res.status(409).json({ message: 'El pedido ya cambió de estado. Vuelve a cargar la lista.' });
  res.json(order);
}));

export default router;
