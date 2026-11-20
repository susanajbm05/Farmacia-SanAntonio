import { NOMBRE_FARMACIA, SUBTITULO } from '../config.js';

// alt vacío cuando el nombre ya aparece escrito al lado del logo
export default function Logo({ size = 48, describe = false }) {
  return (
    <img
      className="logo"
      src="/logo.png"
      width={size}
      height={size}
      alt={describe ? `${NOMBRE_FARMACIA}, ${SUBTITULO.toLowerCase()}` : ''}
    />
  );
}
