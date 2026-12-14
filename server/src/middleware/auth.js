import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'No autenticado' });

    const { id, aud } = jwt.verify(token, process.env.JWT_SECRET);
    if (aud) return res.status(401).json({ message: 'Se requiere acceso del personal' });
    const user = await User.findById(id);
    if (!user || !user.active) return res.status(401).json({ message: 'Usuario no válido' });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Token inválido o expirado' });
  }
}

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'No tienes permiso para esta acción' });
    }
    next();
  };
