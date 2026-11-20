import { MONEDA } from './config.js';

// L 1,250.50 (con espacio fijo para que "L" y el monto no se separen)
export const money = (n) =>
  `${MONEDA}\u00a0${Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const dateTime = (d) =>
  new Date(d).toLocaleString('es', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
