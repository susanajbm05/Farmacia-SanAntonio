import Sale from '../models/Sale.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const httpError = (status, message) => Object.assign(new Error(message), { status });
const round2 = (n) => Math.round(Number(n) * 100) / 100;

/*
 * Registrar una venta.
 * Sin transacciones (funciona con MongoDB local sin réplica): cada paso es una
 * operación atómica y, si algo falla, se deshacen los pasos anteriores.
 *   1) Descuenta stock producto por producto (solo si alcanza).
 *   2) Si es a crédito, suma la deuda (solo si no supera el límite).
 *   3) Guarda la venta.
 */
export async function createSale(req, res) {
  const { items, paymentType = 'cash', customerId, customerName } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw httpError(400, 'La venta debe tener al menos un producto');
  }
  if (!['cash', 'credit'].includes(paymentType)) throw httpError(400, 'Forma de pago inválida');
  if (paymentType === 'credit' && !customerId) {
    throw httpError(400, 'Selecciona un cliente para la venta a crédito');
  }

  // Une líneas repetidas del mismo producto
  const qtyById = new Map();
  for (const it of items) {
    const qty = Number(it.qty);
    if (!it.productId || !Number.isInteger(qty) || qty < 1) {
      throw httpError(400, 'Producto o cantidad inválidos');
    }
    const key = String(it.productId);
    qtyById.set(key, (qtyById.get(key) || 0) + qty);
  }

  const products = await Product.find({ _id: { $in: [...qtyById.keys()] }, active: true });
  if (products.length !== qtyById.size) {
    throw httpError(400, 'Alguno de los productos no existe o está desactivado');
  }

  // El precio y el nombre se toman de la base de datos, nunca del navegador
  const lines = products.map((p) => ({
    product: p._id,
    name: p.name,
    qty: qtyById.get(String(p._id)),
    unitPrice: p.price,
  }));
  const total = round2(lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0));

  // Nombre de quien compra al contado (opcional); en ventas a crédito el cliente es el registrado
  const buyerName = paymentType === 'cash' ? String(customerName || '').trim().slice(0, 120) : '';

  const stockDone = [];
  let creditApplied = false;

  try {
    for (const l of lines) {
      const r = await Product.updateOne(
        { _id: l.product, stock: { $gte: l.qty } },
        { $inc: { stock: -l.qty } }
      );
      if (r.modifiedCount !== 1) throw httpError(409, `Stock insuficiente de ${l.name}`);
      stockDone.push(l);
    }

    if (paymentType === 'credit') {
      const r = await Customer.updateOne(
        {
          _id: customerId,
          active: true,
          $expr: { $lte: [{ $round: [{ $add: ['$balance', total] }, 2] }, '$creditLimit'] },
        },
        [{ $set: { balance: { $round: [{ $add: ['$balance', total] }, 2] } } }]
      );
      if (r.modifiedCount !== 1) {
        throw httpError(409, 'El cliente no existe o esta venta supera su límite de crédito');
      }
      creditApplied = true;
    }

    const sale = await Sale.create({
      items: lines,
      total,
      paymentType,
      customer: paymentType === 'credit' ? customerId : undefined,
      customerName: buyerName,
      seller: req.user._id,
    });
    res.status(201).json(sale);
  } catch (err) {
    await Promise.all(
      stockDone.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.qty } }))
    );
    if (creditApplied) {
      await Customer.updateOne({ _id: customerId }, [
        { $set: { balance: { $round: [{ $max: [0, { $subtract: ['$balance', total] }] }, 2] } } },
      ]);
    }
    throw err;
  }
}

export async function listSales(req, res) {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);

  const filter = {};

  // Búsqueda por nombre del cliente: compras al contado (nombre escrito) y a crédito (cliente registrado)
  const search = String(req.query.search || '').trim();
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    const creditIds = await Customer.find({ name: rx }).distinct('_id');
    filter.$or = [{ customerName: rx }, { customer: { $in: creditIds } }];
  }

  // Fechas: el navegador envía instantes ISO (inicio y fin del día en su zona horaria)
  const from = req.query.from ? new Date(req.query.from) : null;
  const to = req.query.to ? new Date(req.query.to) : null;
  if ((from && !isNaN(from)) || (to && !isNaN(to))) {
    filter.createdAt = {};
    if (from && !isNaN(from)) filter.createdAt.$gte = from;
    if (to && !isNaN(to)) filter.createdAt.$lte = to;
  }

  const [items, total] = await Promise.all([
    Sale.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('customer', 'name')
      .populate('seller', 'name'),
    Sale.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}

// Anular una venta (solo admin): devuelve el stock y reduce la deuda si fue a crédito
export async function voidSale(req, res) {
  const reason = String(req.body?.reason || '').trim();

  // Marca como anulada solo si todavía no lo estaba (evita anular dos veces)
  const sale = await Sale.findOneAndUpdate(
    { _id: req.params.id, status: { $ne: 'voided' } },
    { status: 'voided', voidedAt: new Date(), voidedBy: req.user._id, voidReason: reason },
    { new: true }
  );

  if (!sale) {
    const exists = await Sale.exists({ _id: req.params.id });
    throw httpError(exists ? 409 : 404, exists ? 'Esta venta ya fue anulada' : 'Venta no encontrada');
  }

  await Promise.all(
    sale.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } }))
  );

  if (sale.paymentType === 'credit' && sale.customer) {
    await Customer.updateOne({ _id: sale.customer }, [
      { $set: { balance: { $round: [{ $max: [0, { $subtract: ['$balance', sale.total] }] }, 2] } } },
    ]);
  }

  res.json(sale);
}
