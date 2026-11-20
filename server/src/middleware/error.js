export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function notFound(req, res) {
  res.status(404).json({ message: `Ruta no encontrada: ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) { // eslint-disable-line
  let status = err.status || 500;
  let message = err.message || 'Error del servidor';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'ID inválido';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Ya existe un registro con esos datos';
  }

  if (status === 500) console.error(err);
  res.status(status).json({ message });
}
