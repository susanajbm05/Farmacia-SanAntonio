import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

await mongoose.connect(process.env.MONGO_URI);

const email = (process.env.ADMIN_EMAIL || 'admin@farmacia.com').toLowerCase();
const exists = await User.findOne({ email });

if (exists) {
  console.log('El admin ya existe:', email);
} else {
  await User.create({
    name: process.env.ADMIN_NAME || 'Administrador',
    email,
    password: process.env.ADMIN_PASSWORD || 'Admin1234',
    role: 'admin',
  });
  console.log('Admin creado:', email);
}

await mongoose.disconnect();
