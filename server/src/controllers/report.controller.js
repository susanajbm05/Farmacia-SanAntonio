import Sale from '../models/Sale.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';

const DAY = 86400000;
const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

function validTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
}

export async function dashboard(req, res) {
  const days = Math.min(Math.max(parseInt(req.query.days) || 30, 1), 365);
  const tz = validTimeZone(req.query.tz || 'UTC');

  // Lista de días (YYYY-MM-DD) del período, en la zona horaria del navegador
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const dayList = [
    ...new Set(
      Array.from({ length: days }, (_, i) => fmt.format(new Date(Date.now() - (days - 1 - i) * DAY)))
    ),
  ];

  // Ventas del período (sin las anuladas)
  const [agg] = await Sale.aggregate([
    { $match: { status: { $ne: 'voided' }, createdAt: { $gte: new Date(Date.now() - (days + 1) * DAY) } } },
    { $addFields: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } } } },
    { $match: { day: { $gte: dayList[0] } } },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              total: { $sum: '$total' },
              count: { $sum: 1 },
              cash: { $sum: { $cond: [{ $eq: ['$paymentType', 'cash'] }, '$total', 0] } },
              credit: { $sum: { $cond: [{ $eq: ['$paymentType', 'credit'] }, '$total', 0] } },
            },
          },
        ],
        daily: [{ $group: { _id: '$day', total: { $sum: '$total' }, count: { $sum: 1 } } }],
        products: [
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.product',
              name: { $last: '$items.name' },
              qty: { $sum: '$items.qty' },
              revenue: { $sum: { $multiply: ['$items.qty', '$items.unitPrice'] } },
            },
          },
        ],
      },
    },
  ]);

  const t = agg.totals[0] || { total: 0, count: 0, cash: 0, credit: 0 };
  const dailyMap = new Map(agg.daily.map((d) => [d._id, d]));
  const daily = dayList.map((date) => ({
    date,
    total: round2(dailyMap.get(date)?.total),
    count: dailyMap.get(date)?.count || 0,
  }));

  // Más vendidos
  const top = [...agg.products]
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 10)
    .map((p) => ({ id: p._id, name: p.name, qty: p.qty, revenue: round2(p.revenue) }));

  // Menos vendidos: productos activos con pocas (o cero) ventas; a igual venta, primero el de más stock
  const soldById = new Map(agg.products.map((p) => [String(p._id), p.qty]));
  const active = await Product.find({ active: true }).select('name stock');
  const least = active
    .map((p) => ({ id: p._id, name: p.name, stock: p.stock, qty: soldById.get(String(p._id)) || 0 }))
    .sort((a, b) => a.qty - b.qty || b.stock - a.stock)
    .slice(0, 10);

  // Por cobrar
  const [debt] = await Customer.aggregate([
    { $match: { active: true } },
    {
      $group: {
        _id: null,
        total: { $sum: '$balance' },
        debtors: { $sum: { $cond: [{ $gt: ['$balance', 0] }, 1, 0] } },
      },
    },
  ]);

  // Inventario
  const [lowStock, expiring] = await Promise.all([
    Product.countDocuments({ active: true, $expr: { $lte: ['$stock', '$minStock'] } }),
    Product.countDocuments({
      active: true,
      expiresAt: { $ne: null, $lte: new Date(Date.now() + 60 * DAY) },
    }),
  ]);

  res.json({
    days,
    summary: { total: round2(t.total), count: t.count, cash: round2(t.cash), credit: round2(t.credit) },
    daily,
    top,
    least,
    receivable: { total: round2(debt?.total), debtors: debt?.debtors || 0 },
    inventory: { lowStock, expiring },
  });
}
