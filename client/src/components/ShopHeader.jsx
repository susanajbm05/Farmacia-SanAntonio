import { Link } from 'react-router-dom';
import { NOMBRE_FARMACIA } from '../config.js';
import Logo from './Logo.jsx';

export default function ShopHeader({ children }) {
  return (
    <header className="shop-header">
      <div className="shell shop-header-inner">
        <Link className="shop-brand" to="/">
          <Logo size={52} />
          <span><small>Farmacia</small><strong>{NOMBRE_FARMACIA}</strong></span>
        </Link>
        <nav className="shop-header-actions" aria-label="Navegación de la tienda">
          {children}
        </nav>
      </div>
    </header>
  );
}
