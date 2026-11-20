import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { money } from '../format.js';
import { MoneyCount, IntCount } from '../components/CountUp.jsx';
import Icon from '../components/Icon.jsx';

const PERIODS = [
  { days: 7, label: 'Últimos 7 días' },
  { days: 30, label: 'Últimos 30 días' },
  { days: 90, label: 'Últimos 90 días' },
];
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

const shortDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' });
const longDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

function DailyBars({ data }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...data.map((d) => d.total), 1);
  const shown = active !== null ? data[active] : null;
  const total = data.reduce((s, d) => s + d.total, 0);

  return (
    <>
      <p className="chart-readout" aria-live="polite">
        {shown ? (
          <>
            <strong>{longDate(shown.date)}</strong>: {money(shown.total)} en {shown.count}{' '}
            {shown.count === 1 ? 'venta' : 'ventas'}
          </>
        ) : (
          'Pasa el cursor (o toca) una barra para ver el detalle de ese día.'
        )}
      </p>
      <div
        className="bars"
        role="img"
        aria-label={`Ventas por día, ${money(total)} en total`}
        onMouseLeave={() => setActive(null)}
      >
        {data.map((d, i) => (
          <div
            key={d.date}
            className={`bar-col ${active === i ? 'on' : ''}`}
            style={{ '--i': i }}
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
          >
            <span
              className={`bar ${d.total === 0 ? 'zero' : ''}`}
              style={d.total > 0 ? { height: `${(d.total / max) * 100}%` } : undefined}
            />
          </div>
        ))}
      </div>
      <div className="bar-axis">
        <span>{shortDate(data[0].date)}</span>
        <span>{shortDate(data[data.length - 1].date)}</span>
      </div>
    </>
  );
}

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api(`/reports/dashboard?days=${days}&tz=${encodeURIComponent(tz)}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [days]);

  const invFilter = data ? (data.inventory.lowStock ? 'low' : data.inventory.expiring ? 'expiring' : null) : null;

  return (
    <>
      <div className="page-head">
        <h1>Panel</h1>
        <div className="chips" role="group" aria-label="Período">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              className={`chip ${days === p.days ? 'on' : ''}`}
              aria-pressed={days === p.days}
              onClick={() => setDays(p.days)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && !data && <p className="empty">Cargando…</p>}

      {data && (
        <div className={loading ? 'is-loading' : ''}>
          <section className="stats" aria-label="Resumen">
            <div className="stat">
              <span className="muted small">Vendido en {data.days} {data.days === 1 ? 'día' : 'días'}</span>
              <strong><MoneyCount value={data.summary.total} /></strong>
              <span className="muted small">
                <IntCount value={data.summary.count} /> {data.summary.count === 1 ? 'venta' : 'ventas'}
              </span>
            </div>
            <div className="stat">
              <span className="muted small">Cobrado al contado</span>
              <strong><MoneyCount value={data.summary.cash} /></strong>
              <span className="muted small">A crédito: {money(data.summary.credit)}</span>
            </div>
            <Link
              to="/admin/clientes?debt=1"
              className={`stat stat-link ${data.receivable.total > 0 ? 'stat-warn' : ''}`}
              title="Ver clientes con deuda"
            >
              <span className="stat-go"><Icon name="chevron" size={18} /></span>
              <span className="muted small">Por cobrar</span>
              <strong><MoneyCount value={data.receivable.total} /></strong>
              <span className="muted small">
                {data.receivable.debtors} {data.receivable.debtors === 1 ? 'cliente con deuda' : 'clientes con deuda'}
              </span>
            </Link>
            <Link
              to={invFilter ? `/admin/productos?filter=${invFilter}` : '/admin/productos'}
              className={`stat stat-link ${invFilter ? 'stat-warn' : ''}`}
              title="Ver productos"
            >
              <span className="stat-go"><Icon name="chevron" size={18} /></span>
              <span className="muted small">Inventario</span>
              <strong>{data.inventory.lowStock} con stock bajo</strong>
              <span className="muted small">{data.inventory.expiring} vencidos o por vencer (60 días)</span>
            </Link>
          </section>

          <section className="panel chart-panel">
            <h2>Ventas por día</h2>
            <div key={days}>
              <DailyBars data={data.daily} />
            </div>
          </section>

          <div className="two-col">
            <section className="panel">
              <h2>Más vendidos</h2>
              {data.top.length === 0 ? (
                <p className="empty">Aún no hay ventas en este período.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th className="num">Unidades</th>
                      <th className="num">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.top.map((p) => (
                      <tr key={p.id}>
                        <td className="strong">{p.name}</td>
                        <td className="num">{p.qty}</td>
                        <td className="num">{money(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="panel">
              <h2>Menos vendidos</h2>
              {data.least.length === 0 ? (
                <p className="empty">No hay productos activos.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th className="num">Unidades</th>
                      <th className="num">En stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.least.map((p) => (
                      <tr key={p.id}>
                        <td className="strong">{p.name}</td>
                        <td className="num">{p.qty}</td>
                        <td className="num">{p.stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="hint">Los productos sin ventas aparecen con 0 unidades; a igual venta, primero el de más stock.</p>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
