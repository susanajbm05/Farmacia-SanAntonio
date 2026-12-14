import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NOMBRE_FARMACIA } from '../config.js';
import { dateTime, money } from '../format.js';
import './public-screens.css';

function Header({ onLogout }) {
  return (
    <header className="ph-header">
      <div className="shell ph-header-inner">
        <Link to="/" className="ph-brand">Farmacia <strong>{NOMBRE_FARMACIA}</strong></Link>
        <nav aria-label="Navegación de la tienda">
          {onLogout ? (
            <>
              <Link to="/catalogo">Catálogo</Link>
              <button type="button" onClick={onLogout}>Cerrar sesión</button>
            </>
          ) : <Link to="/admin">Acceso del personal</Link>}
        </nav>
      </div>
    </header>
  );
}

export function PublicHome() {
  return (
    <div className="ph-page">
      <Header />
      <main className="shell ph-home">
        <div className="ph-intro">
          <h1>Haz tu pedido para retirar en farmacia</h1>
          <p>Consulta precios y disponibilidad y arma tu carrito desde el catálogo.</p>
          <Link to="/catalogo" className="btn btn-primary ph-catalog">Ver catálogo</Link>
        </div>
        <section className="ph-guide" aria-labelledby="ph-guide-title">
          <h2 id="ph-guide-title">Cómo hacer tu pedido</h2>
          <ol>
            <li><strong>Elige tus productos</strong><span>Añádelos al carrito desde el catálogo.</span></li>
            <li><strong>Envía el pedido</strong><span>Inicia sesión al confirmar el pedido.</span></li>
            <li><strong>Retíralo en farmacia</strong><span>Consulta el estado en Mi cuenta y paga en el mostrador.</span></li>
          </ol>
        </section>
      </main>
    </div>
  );
}

const visits = [
  { id: 'orders', label: 'Mis pedidos', empty: 'Aún no tienes pedidos.' },
  { id: 'sales', label: 'Compras', empty: 'Aún no tienes compras vinculadas a tu cuenta.' },
  { id: 'payments', label: 'Abonos', empty: 'Aún no tienes abonos registrados.' },
];

const itemNames = (items) => items?.map((item) => item.qty + ' × ' + item.name).join(', ');

function OrderStatus({ status, statuses }) {
  return <span className={'ph-status ph-status-' + status}>{statuses[status] || 'Estado pendiente'}</span>;
}

export function PublicAccount({ data, error, confirmed, statuses, onLogout }) {
  const [view, setView] = useState(visits[0]);
  const latest = data?.orders[0];
  const entries = data?.[view.id] || [];

  return (
    <div className="ph-page">
      <Header onLogout={onLogout} />
      <main className="shell ph-account">
        <h1>Mi cuenta</h1>
        {confirmed && <p className="ph-notice" role="status">Pedido recibido. Consulta su estado aquí.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {!data && !error && <p role="status">Cargando tu cuenta…</p>}
        {data && (
          <>
            <div className="ph-overview">
              <section className="ph-card">
                <p>Hola,</p>
                <h2>{data.name}</h2>
              </section>
              <section className="ph-card ph-balance">
                <h2>Saldo pendiente</h2>
                <strong>{money(data.balance)}</strong>
              </section>
            </div>

            {latest && (
              <section className="ph-card ph-latest">
                <div>
                  <h2>Último pedido</h2>
                  <p>{itemNames(latest.items)}</p>
                </div>
                <div className="ph-latest-amount">
                  <OrderStatus status={latest.status} statuses={statuses} />
                  <strong>{money(latest.total)}</strong>
                </div>
              </section>
            )}

            <div className="ph-tabs" role="group" aria-label="Historial de la cuenta">
              {visits.map((tab) => (
                <button key={tab.id} type="button" aria-pressed={view.id === tab.id}
                  onClick={() => setView(tab)}>{tab.label}</button>
              ))}
            </div>
            <section className="ph-card ph-history" aria-label={view.label}>
              {entries.length ? (
                <ul>
                  {entries.map((entry) => (
                    <li key={entry._id}>
                      <div>
                        <strong>{itemNames(entry.items) || 'Abono'}</strong>
                        <time dateTime={entry.createdAt}>{dateTime(entry.createdAt)}</time>
                        {view.id === 'orders' && <OrderStatus status={entry.status} statuses={statuses} />}
                      </div>
                      <strong>{money(entry.total ?? entry.amount)}</strong>
                    </li>
                  ))}
                </ul>
              ) : <p>{view.empty}</p>}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
