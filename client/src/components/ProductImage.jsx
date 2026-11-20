import { useState } from 'react';
import Icon from './Icon.jsx';

const ICON_SIZE = { thumb: 18, card: 46, large: 72 };

// Foto del producto o un marcador limpio si todavía no tiene
export default function ProductImage({ src, alt = '', size = 'card' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`img-ph ${size}`} aria-hidden="true">
        <Icon name="pill" size={ICON_SIZE[size] || 46} />
      </div>
    );
  }
  return (
    <img
      className={`prod-img ${size}`}
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
