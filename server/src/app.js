import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import shopRoutes, { staffOrders } from './routes/shop.routes.js';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import publicRoutes from './routes/public.routes.js';
import customerRoutes from './routes/customer.routes.js';
import saleRoutes from './routes/sale.routes.js';
import reportRoutes from './routes/report.routes.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '3mb' })); // las fotos de productos llegan como data URL
app.use(morgan('dev'));

app.get('/', (req, res) => res.json({ name: 'API Farmacia', status: 'ok' }));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/shop', shopRoutes);
app.use('/api/orders', staffOrders);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
