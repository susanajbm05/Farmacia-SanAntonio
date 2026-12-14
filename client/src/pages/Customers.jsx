import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useFeedback } from '../components/Feedback.jsx';
import { money, dateTime } from '../format.js';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';

function CustomerForm({ customer, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    creditLimit: customer?.creditLimit ?? '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        creditLimit: Number(form.creditLimit || 0),
      };
      if (customer) await api(`/customers/${customer._id}`, { method: 'PUT', body });
      else await api('/customers', { method: 'POST', body });
      onSaved(customer ? 'Cliente actualizado' : 'Cliente agregado');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={customer ? 'Editar cliente' : 'Nuevo cliente'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="grid-2">
          <label className="field span-2">
            <span>Nombre</span>
            <input value={form.name} onChange={set('name')} required autoFocus />
          </label>
          <label className="field">
            <span>Teléfono</span>
            <input value={form.phone} onChange={set('phone')} />
          </label>
          <label className="field">
            <span>Límite de crédito</span>
            <input type="number" min="0" step="0.01" value={form.creditLimit} onChange={set('creditLimit')} />
          </label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cliente'}</button>
        </div>
      </form>
    </Modal>
  );
}

function PortalForm({ customer, onClose, onSaved }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api(`/customers/${customer._id}/portal`, {
        method: 'PUT', body: { email: fields.get('email'), password: fields.get('password') },
      });
      onSaved('Acceso del cliente guardado');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Acceso de ${customer.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field">Correo
          <input name="email" type="email" defaultValue={customer.portalEmail} autoComplete="off" required />
        </label>
        <label className="field">Nueva contraseña
          <input name="password" type="password" minLength={10} autoComplete="new-password" required />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy}>Guardar acceso</button>
        </div>
      </form>
    </Modal>
  );
}

function PaymentForm({ customer, onClose, onSaved }) {
  const [amount, setAmount] = useState(Number(customer.balance).toFixed(2));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api(`/customers/${customer._id}/payments`, {
        method: 'POST',
        body: { amount: Number(amount) },
      });
      onSaved(`Abono de ${money(Number(amount))} registrado`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const remaining = Math.max(customer.balance - (Number(amount) || 0), 0);

  return (
    <Modal title={`Abono de ${customer.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="muted">Deuda actual: <strong className="debt">{money(customer.balance)}</strong></p>
        <label className="field">
          <span>Monto del abono</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            max={customer.balance}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            autoFocus
          />
        </label>
        <div className="chips quick">
          <button type="button" className="chip" onClick={() => setAmount(Number(customer.balance).toFixed(2))}>
            Pagar todo
          </button>
          <button type="button" className="chip" onClick={() => setAmount((customer.balance / 2).toFixed(2))}>
            La mitad
          </button>
        </div>
        <p className="hint">Quedaría debiendo: {money(remaining)}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Guardando…' : 'Registrar abono'}</button>
        </div>
      </form>
    </Modal>
  );
}

function History({ customer, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/customers/${customer._id}`).then(setData).catch((e) => setError(e.message));
  }, [customer._id]);

  const rows = data
    ? [
        ...data.sales.map((s) => ({
          id: s._id,
          date: s.createdAt,
          label: 'Compra a crédito',
          detail: s.items.map((i) => `${i.qty} x ${i.name}`).join(', '),
          amount: s.total,
        })),
        ...data.payments.map((p) => ({
          id: p._id,
          date: p.createdAt,
          label: 'Abono',
          detail: '',
          amount: -p.amount,
        })),
      ].sort((a, b) => new Date(b.date) - new Date(a.date))
    : [];

  return (
    <Modal title={`Historial de ${customer.name}`} onClose={onClose}>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!data && !error && <ListSkeleton rows={3} />}
      {data && (
        <>
          <p className="muted">
            Deuda actual: <strong className="debt">{money(data.customer.balance)}</strong>
          </p>
          <div className="table-wrap">
            <table>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="strong">{r.label}</div>
                      <div className="muted small">{dateTime(r.date)}</div>
                      {r.detail && <div className="small">{r.detail}</div>}
                    </td>
                    <td className={`num ${r.amount < 0 ? 'paid' : ''}`}>
                      {r.amount < 0 ? `-${money(-r.amount)}` : money(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="empty">Este cliente todavía no tiene movimientos.</p>}
          </div>
        </>
      )}
      <div className="modal-actions">
        <button className="btn btn-primary" onClick={onClose}>Cerrar</button>
      </div>
    </Modal>
  );
}

export default function Customers() {
  const { user } = useAuth();
  const { toast } = useFeedback();
  const isAdmin = user.role === 'admin';
  const [params] = useSearchParams();

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [onlyDebt, setOnlyDebt] = useState(params.get('debt') === '1');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { type: 'form' | 'pay' | 'history', customer }

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (onlyDebt) q.set('debtors', 'true');
      setItems(await api(`/customers?${q}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [search, onlyDebt]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const owed = items.reduce((sum, c) => sum + c.balance, 0);
  const close = () => setModal(null);
  const saved = (message) => {
    setModal(null);
    toast(message);
    load();
  };

  return (
    <>
      <div className="page-head">
        <h1>Clientes con crédito</h1>
        {isAdmin && (
          <button className="btn btn-primary btn-icon" onClick={() => setModal({ type: 'form', customer: null })}>
            <Icon name="plus" size={18} />
            Agregar cliente
          </button>
        )}
      </div>

      <section className="alerts" aria-label="Resumen de deudas">
        <div className={`alert-card static ${owed > 0 ? 'warn' : ''}`}>
          <strong>{money(owed)}</strong>
          <span>por cobrar en los clientes mostrados</span>
        </div>
        <button
          className={`alert-card ${onlyDebt ? 'selected' : ''}`}
          aria-pressed={onlyDebt}
          onClick={() => setOnlyDebt((v) => !v)}
        >
          <strong>{items.filter((c) => c.balance > 0).length}</strong>
          <span>{onlyDebt ? 'clientes con deuda (clic para ver todos)' : 'clientes con deuda (clic para filtrar)'}</span>
        </button>
      </section>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar por nombre o teléfono"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Buscar clientes"
        />
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th className="num">Límite</th>
              <th className="num">Deuda</th>
              <th className="num">Disponible</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {items.map((c) => {
              const pct = c.creditLimit > 0 ? Math.min((c.balance / c.creditLimit) * 100, 100) : c.balance > 0 ? 100 : 0;
              const level = pct >= 90 ? 'danger' : pct >= 60 ? 'warn' : 'ok';
              return (
                <tr key={c._id}>
                  <td>
                    <div className="strong">{c.name}</div>
                    <div className="muted small">{c.phone || 'Sin teléfono'}</div>
                  </td>
                  <td className="num">{money(c.creditLimit)}</td>
                  <td className="num">
                    <div className={c.balance > 0 ? 'debt' : ''}>{money(c.balance)}</div>
                    <div className="meter" title={`${Math.round(pct)}% del crédito usado`} aria-hidden="true">
                      <i className={level} style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  <td className="num">{money(Math.max(c.creditLimit - c.balance, 0))}</td>
                  <td className="actions">
                    {c.balance > 0 && (
                      <button className="btn btn-quiet" onClick={() => setModal({ type: 'pay', customer: c })}>
                        Abonar
                      </button>
                    )}
                    <button className="btn btn-quiet" onClick={() => setModal({ type: 'history', customer: c })}>
                      Historial
                    </button>
                    {isAdmin && (
                      <button className="btn btn-quiet" onClick={() => setModal({ type: 'portal', customer: c })}>
                        Acceso web
                      </button>
                    )}
                    {isAdmin && (
                      <button className="btn btn-quiet" onClick={() => setModal({ type: 'form', customer: c })}>
                        Editar
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {loading && items.length === 0 && <ListSkeleton />}
        {!loading && items.length === 0 && (
          <p className="empty">
            {search || onlyDebt
              ? 'No hay clientes que coincidan con el filtro.'
              : 'Todavía no hay clientes. Usa "Agregar cliente" para registrar el primero.'}
          </p>
        )}
      </div>

      {modal?.type === 'form' && <CustomerForm customer={modal.customer} onClose={close} onSaved={saved} />}
      {modal?.type === 'portal' && <PortalForm customer={modal.customer} onClose={close} onSaved={saved} />}
      {modal?.type === 'pay' && <PaymentForm customer={modal.customer} onClose={close} onSaved={saved} />}
      {modal?.type === 'history' && <History customer={modal.customer} onClose={close} />}
    </>
  );
}
