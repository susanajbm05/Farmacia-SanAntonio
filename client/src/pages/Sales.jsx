import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useFeedback } from '../components/Feedback.jsx';
import { money, dateTime } from '../format.js';
import NewSaleModal from '../components/NewSaleModal.jsx';
import Icon from '../components/Icon.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';

export default function Sales() {
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user.role === 'admin';
  const [params, setParams] = useSearchParams();

  const [newOpen, setNewOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  // Desde el Inicio se puede llegar directo a "Nueva venta"
  useEffect(() => {
    if (params.get('nueva') === '1') {
      setNewOpen(true);
      setParams({}, { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLoading(true);
    setError('');
    const t = setTimeout(() => {
      const q = new URLSearchParams({ limit: 10, page });
      if (search.trim()) q.set('search', search.trim());
      if (from) q.set('from', new Date(`${from}T00:00:00`).toISOString());
      if (to) q.set('to', new Date(`${to}T23:59:59.999`).toISOString());
      api(`/sales?${q}`)
        .then((d) => {
          setRows(d.items);
          setPages(d.pages || 1);
          setTotal(d.total);
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [page, search, from, to, reload]);

  const hasFilters = search || from || to;
  const clearFilters = () => {
    setSearch('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  function onSaleDone() {
    setNewOpen(false);
    setPage(1);
    setReload((n) => n + 1);
  }

  async function voidSale(s) {
    const extra = s.paymentType === 'credit' ? ' y se reducirá la deuda del cliente' : '';
    const res = await confirm({
      title: 'Anular venta',
      message: `Se anulará la venta de ${money(s.total)}: se devolverá el stock${extra}.`,
      confirmLabel: 'Anular venta',
      danger: true,
      askReason: true,
    });
    if (!res) return;
    try {
      await api(`/sales/${s._id}/void`, { method: 'POST', body: { reason: res.reason } });
      toast('Venta anulada');
      setReload((n) => n + 1);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Ventas</h1>
        <button className="btn btn-primary btn-icon" onClick={() => setNewOpen(true)}>
          <Icon name="plus" size={18} />
          Nueva venta
        </button>
      </div>

      <section className="filters" aria-label="Buscar en el historial">
        <label className="field search">
          <span>Cliente</span>
          <input
            type="search"
            placeholder="Buscar por nombre del cliente"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="field">
          <span>Desde</span>
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="field">
          <span>Hasta</span>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {hasFilters && (
          <button className="btn btn-quiet" onClick={clearFilters}>Limpiar filtros</button>
        )}
        <span className="muted filters-count">{total} {total === 1 ? 'venta' : 'ventas'}</span>
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Detalle</th>
              <th>Pago y cliente</th>
              <th className="num">Total</th>
              {isAdmin && <th aria-label="Acciones" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const voided = s.status === 'voided';
              const credit = s.paymentType === 'credit';
              const name = credit ? s.customer?.name || 'Cliente' : s.customerName;
              return (
                <tr key={s._id} className={voided ? 'row-off' : ''}>
                  <td>{dateTime(s.createdAt)}</td>
                  <td>
                    {s.items.map((i) => `${i.qty} x ${i.name}`).join(', ')}
                    {voided && <span className="badge danger">Anulada</span>}
                    {voided && s.voidReason && <div className="muted small">Motivo: {s.voidReason}</div>}
                  </td>
                  <td>
                    <span className="strong">{credit ? 'Crédito' : 'Contado'}</span>:{' '}
                    {name ? name : <span className="muted">Sin nombre</span>}
                  </td>
                  <td className="num">{money(s.total)}</td>
                  {isAdmin && (
                    <td className="actions">
                      {!voided && (
                        <button className="btn btn-quiet danger-text" onClick={() => voidSale(s)}>Anular</button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {loading && rows.length === 0 && <ListSkeleton />}
        {!loading && rows.length === 0 && (
          <p className="empty">
            {hasFilters
              ? 'No hay ventas que coincidan con la búsqueda o las fechas.'
              : 'Todavía no hay ventas registradas. Usa "Nueva venta" para registrar la primera.'}
          </p>
        )}
      </div>

      {pages > 1 && (
        <div className="pager">
          <button className="btn btn-quiet" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
          <span className="muted">Página {page} de {pages}</span>
          <button className="btn btn-quiet" disabled={page >= pages} onClick={() => setPage(page + 1)}>Siguiente</button>
        </div>
      )}

      {newOpen && <NewSaleModal onClose={() => setNewOpen(false)} onDone={onSaleDone} />}
    </>
  );
}
