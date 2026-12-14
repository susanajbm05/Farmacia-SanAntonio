import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { money } from '../format.js';
import Icon from '../components/Icon.jsx';

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function MenuCard({ to, href, icon, title, text, stat, warn }) {
  const body = (
    <>
      <span className="menu-icon"><Icon name={icon} size={22} /></span>
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <span className={`menu-stat ${warn ? 'warn' : ''}`}>
        <span>{stat}</span>
        <Icon name="chevron" size={18} />
      </span>
    </>
  );
  return href ? (
    <a className="menu-card" href={href} target="_blank" rel="noreferrer">{body}</a>
  ) : (
    <Link className="menu-card" to={to}>{body}</Link>
  );
}

export default function Home() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [low, setLow] = useState(null);
  const [debt, setDebt] = useState(null);
  const [today, setToday] = useState(null);

  useEffect(() => {
    api('/products/alerts/low-stock').then((r) => setLow(r.length)).catch(() => {});
    api('/customers?debtors=true')
      .then((r) => setDebt({ count: r.length, total: r.reduce((s, c) => s + c.balance, 0) }))
      .catch(() => {});
    if (isAdmin) {
      api(`/reports/dashboard?days=1&tz=${encodeURIComponent(tz)}`)
        .then((d) => setToday(d.summary))
        .catch(() => {});
    }
  }, [isAdmin]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const date = cap(new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }));

  return (
    <>
      <header className="home-head">
        <h1>{greeting}, {user.name.split(' ')[0]}</h1>
        <p className="muted">{date}. ¿Qué quieres hacer?</p>
      </header>

      <div className="cards">
        {isAdmin && (
          <MenuCard
            to="/admin/panel"
            icon="chart"
            title="Panel"
            text="Ventas por período, más y menos vendidos y resultados."
            stat={today ? `Hoy: ${money(today.total)} en ${today.count} ${today.count === 1 ? 'venta' : 'ventas'}` : 'Ver resultados'}
          />
        )}
        <MenuCard
          to="/admin/ventas?nueva=1"
          icon="cart"
          title="Ventas"
          text="Registra ventas de contado o a crédito y consulta el historial."
          stat="Hacer una nueva venta"
        />
        <MenuCard
          to="/admin/productos"
          icon="pill"
          title="Productos"
          text="Inventario, precios y fechas de vencimiento."
          stat={low === null ? 'Ver inventario' : low > 0 ? `${low} con stock bajo` : 'Inventario al día'}
          warn={low > 0}
        />
        <MenuCard
          to="/admin/clientes"
          icon="users"
          title="Clientes"
          text="Créditos, deudas pendientes y abonos."
          stat={debt === null ? 'Ver clientes' : debt.count > 0 ? `${money(debt.total)} por cobrar` : 'Sin deudas pendientes'}
          warn={debt && debt.count > 0}
        />
        <MenuCard
          href="/catalogo"
          icon="eye"
          title="Catálogo público"
          text="Lo que ven tus clientes: precios y disponibilidad."
          stat="Se abre en otra pestaña"
        />
      </div>
    </>
  );
}
