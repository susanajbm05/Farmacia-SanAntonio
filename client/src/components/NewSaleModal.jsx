import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useFeedback } from './Feedback.jsx';
import { money } from '../format.js';
import { CLIENTE_CONTADO_OBLIGATORIO } from '../config.js';
import Modal from './Modal.jsx';

export default function NewSaleModal({ onClose, onDone }) {
  const { toast, confirm } = useFeedback();
  const searchRef = useRef(null);

  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);

  const [cart, setCart] = useState([]); // { product, qty }
  const [paymentType, setPaymentType] = useState('cash');
  const [buyerName, setBuyerName] = useState('');
  const [received, setReceived] = useState('');
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/customers').then(setCustomers).catch(() => {});
  }, []);

  // Coincidencias en tiempo real
  useEffect(() => {
    const q = search.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    let cancelled = false;
    const t = setTimeout(() => {
      api(`/products?limit=8&search=${encodeURIComponent(q)}`)
        .then((d) => {
          if (cancelled) return;
          setResults(d.items.filter((p) => p.active));
          setHighlight(0);
        })
        .catch((e) => !cancelled && setError(e.message))
        .finally(() => !cancelled && setSearching(false));
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search]);

  function add(p) {
    if (p.stock < 1) return;
    const existing = cart.find((l) => l.product._id === p._id);
    if (existing && existing.qty >= p.stock) {
      toast(`Ya agregaste todas las unidades en stock de ${p.name}`, 'error');
    } else {
      setCart((c) => {
        const i = c.findIndex((l) => l.product._id === p._id);
        if (i >= 0) {
          const next = [...c];
          next[i] = { ...next[i], qty: next[i].qty + 1 };
          return next;
        }
        return [...c, { product: p, qty: 1 }];
      });
    }
    setError('');
    setSearch('');
    setResults([]);
    setListOpen(false);
    searchRef.current?.focus();
  }

  function onSearchKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setListOpen(true);
      setHighlight((h) => Math.min(h + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[highlight]) add(results[highlight]);
    }
  }

  function setQty(id, value) {
    setCart((c) =>
      c.map((l) =>
        l.product._id === id
          ? { ...l, qty: Math.max(1, Math.min(Number(value) || 1, l.product.stock)) }
          : l
      )
    );
  }

  const remove = (id) => setCart((c) => c.filter((l) => l.product._id !== id));

  const total = cart.reduce((sum, l) => sum + l.qty * l.product.price, 0);
  const selected = customers.find((c) => c._id === customerId);
  const available = selected ? selected.creditLimit - selected.balance : 0;
  const change = received === '' ? null : Number(received) - total;
  const nameMissing = paymentType === 'cash' && CLIENTE_CONTADO_OBLIGATORIO && buyerName.trim().length < 3;
  const overLimit = paymentType === 'credit' && selected && total > available + 0.001;
  const canSubmit =
    cart.length > 0 &&
    !nameMissing &&
    (paymentType === 'cash' || (customerId && !overLimit));

  const showList = listOpen && search.trim().length > 0;

  // Esc o "Cancelar": primero cierra la lista; si hay productos en la venta, pide confirmar
  async function requestClose() {
    if (showList) {
      setListOpen(false);
      return;
    }
    if (cart.length > 0) {
      const res = await confirm({
        title: '¿Descartar la venta?',
        message: 'Hay productos en la venta actual que todavía no se han registrado.',
        confirmLabel: 'Descartar',
        danger: true,
      });
      if (!res) return;
    }
    onClose();
  }

  async function submit() {
    setError('');
    setBusy(true);
    try {
      const sale = await api('/sales', {
        method: 'POST',
        body: {
          items: cart.map((l) => ({ productId: l.product._id, qty: l.qty })),
          paymentType,
          customerId: paymentType === 'credit' ? customerId : undefined,
          customerName: paymentType === 'cash' ? buyerName.trim() : undefined,
        },
      });
      toast(`Venta registrada por ${money(sale.total)}`);
      onDone();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Nueva venta" onClose={requestClose} wide>
      <label className="field">
        <span>Buscar producto</span>
        <div className="combo">
          <input
            ref={searchRef}
            type="search"
            role="combobox"
            aria-expanded={showList}
            aria-controls="sale-results"
            aria-autocomplete="list"
            placeholder="Escribe el nombre del producto"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setListOpen(true);
            }}
            onFocus={() => setListOpen(true)}
            onBlur={() => setListOpen(false)}
            onKeyDown={onSearchKey}
            autoComplete="off"
            autoFocus
          />
          {showList && (
            <ul id="sale-results" className="combo-list" role="listbox">
              {searching && results.length === 0 && <li className="combo-note">Buscando…</li>}
              {!searching && results.length === 0 && (
                <li className="combo-note">No hay productos activos con ese nombre.</li>
              )}
              {results.map((p, i) => (
                <li
                  key={p._id}
                  role="option"
                  aria-selected={i === highlight}
                  aria-disabled={p.stock < 1}
                  className={`combo-option ${i === highlight ? 'on' : ''} ${p.stock < 1 ? 'off' : ''}`}
                  onMouseEnter={() => setHighlight(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    add(p);
                  }}
                >
                  <span className="combo-main">
                    <span className="strong">{p.name}</span>
                    <span className="muted small">{p.category}</span>
                  </span>
                  <span className="combo-meta">
                    <span className="strong">{money(p.price)}</span>
                    <span className={`stock-note ${p.stock < 1 ? 'out' : p.stock <= p.minStock ? 'low' : ''}`}>
                      {p.stock < 1 ? 'Agotado' : `${p.stock} disponibles`}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </label>

      <div className="sale-grid">
        <section className="sale-cart" aria-label="Venta actual">
          <h3 className="sub-title">Venta actual</h3>
          {cart.length === 0 && (
            <p className="muted">Busca un producto y selecciónalo para agregarlo a la venta.</p>
          )}
          {cart.map((l) => (
            <div className="cart-line" key={l.product._id}>
              <div>
                <div className="strong">{l.product.name}</div>
                <div className="muted small">{money(l.product.price)} c/u</div>
              </div>
              <div className="stepper">
                <button type="button" onClick={() => setQty(l.product._id, l.qty - 1)} disabled={l.qty <= 1} aria-label="Menos">−</button>
                <input
                  type="number"
                  min="1"
                  max={l.product.stock}
                  value={l.qty}
                  onChange={(e) => setQty(l.product._id, e.target.value)}
                  aria-label={`Cantidad de ${l.product.name}`}
                />
                <button type="button" onClick={() => setQty(l.product._id, l.qty + 1)} disabled={l.qty >= l.product.stock} aria-label="Más">+</button>
              </div>
              <span className="line-total" title="Subtotal">{money(l.qty * l.product.price)}</span>
              <button type="button" className="btn btn-quiet danger-text" onClick={() => remove(l.product._id)}>
                Quitar
              </button>
            </div>
          ))}
        </section>

        <aside className="sale-side">
          <div className="cart-total">
            <span>Total</span>
            <span>{money(total)}</span>
          </div>

          <div className="seg" role="radiogroup" aria-label="Forma de pago">
            <label>
              <input type="radio" name="pay" checked={paymentType === 'cash'} onChange={() => setPaymentType('cash')} />
              Contado
            </label>
            <label>
              <input type="radio" name="pay" checked={paymentType === 'credit'} onChange={() => setPaymentType('credit')} />
              A crédito
            </label>
          </div>

          {paymentType === 'cash' && (
            <>
              <label className="field">
                <span>Nombre y apellido del cliente{CLIENTE_CONTADO_OBLIGATORIO ? '' : ' (opcional)'}</span>
                <input
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Ej. Juan Pérez"
                  maxLength={120}
                  autoComplete="off"
                />
              </label>
              {nameMissing && <p className="hint">Escribe el nombre y apellido para poder registrar la venta.</p>}
              <label className="field">
                <span>Efectivo recibido (opcional)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={received}
                  onChange={(e) => setReceived(e.target.value)}
                  placeholder="Para calcular el cambio"
                />
              </label>
              {change !== null && cart.length > 0 && (
                <p className={`change ${change < 0 ? 'bad' : 'good'}`}>
                  {change >= 0 ? `Cambio: ${money(change)}` : `Faltan ${money(-change)}`}
                </p>
              )}
            </>
          )}

          {paymentType === 'credit' && (
            <>
              <label className="field">
                <span>Cliente</span>
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  <option value="">Selecciona un cliente</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </label>
              {customers.length === 0 && (
                <p className="hint">Aún no hay clientes con crédito. Regístralos en la sección Clientes.</p>
              )}
              {selected && (
                <p className={`credit-box ${overLimit ? 'bad' : ''}`}>
                  Crédito disponible: <strong>{money(available)}</strong>
                  {overLimit && <span> (esta venta lo supera por {money(total - available)})</span>}
                </p>
              )}
            </>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn btn-quiet" onClick={requestClose}>Cancelar</button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={busy || !canSubmit}>
              {busy ? 'Registrando…' : 'Registrar venta'}
            </button>
          </div>
        </aside>
      </div>
    </Modal>
  );
}
