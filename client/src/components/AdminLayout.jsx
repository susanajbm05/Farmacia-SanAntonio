import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { NOMBRE_FARMACIA, SUBTITULO } from '../config.js';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const isAdmin = user.role === 'admin';

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const links = [
    { to: '/admin', icon: 'home', label: 'Inicio', end: true },
    isAdmin && { to: '/admin/panel', icon: 'chart', label: 'Panel' },
    { to: '/admin/pedidos', icon: 'cart', label: 'Pedidos' },
    { to: '/admin/ventas', icon: 'cart', label: 'Ventas' },
    { to: '/admin/productos', icon: 'pill', label: 'Productos' },
    { to: '/admin/clientes', icon: 'users', label: 'Clientes' },
  ].filter(Boolean);

  return (
    <div className="app">
      <div className="mobilebar">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Abrir menú">
          <Icon name="menu" size={24} />
        </button>
        <Logo size={34} />
        <strong className="brand-name">{NOMBRE_FARMACIA}</strong>
      </div>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Menú principal">
        <Link to="/admin" className="side-brand">
          <Logo size={56} />
          <span>
            <span className="brand-name">{NOMBRE_FARMACIA}</span>
            <span className="brand-sub">{SUBTITULO}</span>
          </span>
        </Link>

        <nav className="side-nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className="side-link">
              <Icon name={l.icon} />
              <span>{l.label}</span>
            </NavLink>
          ))}
          <a className="side-link" href="/catalogo" target="_blank" rel="noreferrer">
            <Icon name="eye" />
            <span>Catálogo público</span>
          </a>
        </nav>

        <div className="side-foot">
          <div className="side-user">
            <strong>{user.name}</strong>
            <span>{isAdmin ? 'Administrador' : 'Vendedor'}</span>
          </div>
          <button className="side-link side-logout" onClick={logout}>
            <Icon name="logout" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="page">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
