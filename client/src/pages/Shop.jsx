import { PublicAccount } from './PublicScreens.jsx';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { api } from '../api.js';
import { dateTime, money } from '../format.js';

const cartKey = 'farmacia_carrito';
const tokenKey = 'farmacia_cliente_token';
const statusLabels = {
  pending: 'Pendiente de confirmar', ready: 'Listo para retirar', collected: 'Entregado', cancelled: 'Cancelado',
};

export const customerSignedIn = () => Boolean(sessionStorage.getItem(tokenKey));

function shopApi(path, options = {}) {
  return api('/shop' + path, { ...options, token: sessionStorage.getItem(tokenKey) });
}

export function readCart() {
  try {
    return JSON.parse(localStorage.getItem(cartKey)) || { items: [] };
  } catch {
    return { items: [] };
  }
}

function saveCart(items) {
  const cart = { items, requestId: crypto.randomUUID() };
  localStorage.setItem(cartKey, JSON.stringify(cart));
  return cart;
}

export function addToCart(product) {
  const cart = readCart();
  const existing = cart.items.find((item) => item.id === product.id);
  if (!existing && cart.items.length >= 30) return cart;
  if (existing) {
    return saveCart(cart.items.map((item) => item.id === product.id
      ? { ...item, image: product.image, price: product.price, qty: Math.min(item.qty + 1, 99) }
      : item));
  }
  return saveCart([...cart.items, { id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 }]);
}

export function CustomerLogin() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { token } = await shopApi('/login', {
        method: 'POST', body: { email: fields.get('email'), password: fields.get('password') },
      });
      sessionStorage.setItem(tokenKey, token);
      navigate(params.get('volver') === 'carrito' ? '/carrito' : '/mi-cuenta', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <h1>Acceso de clientes</h1>
        <p className="muted">Solicita tu cuenta al personal de la farmacia.</p>
        <label className="field">Correo <input name="email" type="email" autoComplete="username" required /></label>
        <label className="field">Contraseña
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <Link to={params.get('volver') === 'carrito' ? '/carrito' : '/catalogo'} className="back-link">Volver a la tienda</Link>
      </form>
    </div>
  );
}

export function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(readCart);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const units = cart.items.reduce((sum, item) => sum + item.qty, 0);
  const total = Math.round(cart.items.reduce((sum, item) => sum + item.qty * item.price, 0) * 100) / 100;

  function change(id, qty) {
    if (!Number.isInteger(qty) || qty < 0 || qty > 99) return;
    setCart(saveCart(cart.items.flatMap((item) => {
      if (item.id !== id) return [item];
      return qty ? [{ ...item, qty }] : [];
    })));
    setError('');
  }

  async function order() {
    setBusy(true);
    setError('');
    try {
      const saved = await shopApi('/orders', {
        method: 'POST',
        body: {
          requestId: cart.requestId, expectedTotal: total,
          lines: cart.items.map(({ id, qty }) => ({ id, qty })),
        },
      });
      saveCart([]);
      navigate('/mi-cuenta', { state: { confirmedOrder: saved._id }, replace: true });
    } catch (err) {
      if (err.status === 401) {
        sessionStorage.removeItem(tokenKey);
        navigate('/clientes/acceso?volver=carrito');
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const signedIn = customerSignedIn();

  return (
    <main className="shell cart-page">
      <Link to="/catalogo" className="cart-back"><Icon name="left" size={18} /> Seguir comprando</Link>
      <div className="cart-heading">
        <span className="storefront-icon"><Icon name="cart" size={26} /></span>
        <div>
          <h1>Mi carrito</h1>
          <p className="muted" aria-live="polite">{units} {units === 1 ? 'unidad' : 'unidades'}</p>
        </div>
      </div>

      {cart.items.length === 0 ? (
        <div className="cart-empty">
          <span className="storefront-icon"><Icon name="cart" size={32} /></span>
          <h2>Tu carrito está vacío</h2>
          <p>Agrega un producto del catálogo para preparar tu pedido.</p>
          <Link to="/catalogo" className="btn btn-primary">Ver catálogo</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-products" aria-labelledby="cart-products-title">
            <h2 id="cart-products-title">Productos</h2>
            <ul>
              {cart.items.map((item) => (
                <li className="cart-item" key={item.id}>
                  <div className="cart-item-media">
                    <ProductImage src={item.image} size="thumb" />
                  </div>
                  <div className="cart-item-info">
                    <h3>{item.name}</h3>
                    <p className="muted small">{money(item.price)} por unidad</p>
                    <button className="cart-remove" disabled={busy} onClick={() => change(item.id, 0)}
                      aria-label={`Quitar ${item.name} del carrito`}>Quitar</button>
                  </div>
                  <div className="cart-item-controls">
                    <div className="cart-stepper" role="group" aria-label={`Cantidad de ${item.name}`}>
                      <button type="button" disabled={busy || item.qty === 1} onClick={() => change(item.id, item.qty - 1)}
                        aria-label={`Reducir cantidad de ${item.name}`}>−</button>
                      <span>{item.qty}</span>
                      <button type="button" disabled={busy || item.qty === 99} onClick={() => change(item.id, item.qty + 1)}
                        aria-label={`Aumentar cantidad de ${item.name}`}>+</button>
                    </div>
                    <strong className="cart-item-total">{money(item.price * item.qty)}</strong>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <aside className="cart-summary" aria-labelledby="cart-summary-title">
            <h2 id="cart-summary-title">Resumen del pedido</h2>
            <dl>
              <div><dt>Subtotal</dt><dd>{money(total)}</dd></div>
              <div><dt>Entrega</dt><dd>Retiro en farmacia</dd></div>
              <div className="cart-total"><dt>Total a pagar</dt><dd>{money(total)}</dd></div>
            </dl>
            <div className="cart-pickup">
              <Icon name="home" size={20} />
              <p>Pagas al retirar. En <strong>Mi cuenta</strong> podrás consultar cuándo está listo.</p>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            {signedIn ? (
              <button className="btn btn-primary cart-submit" disabled={busy} onClick={order}>
                {busy ? 'Enviando…' : 'Enviar pedido'} <Icon name="chevron" size={17} />
              </button>
            ) : (
              <Link className="btn btn-primary cart-submit" to="/clientes/acceso?volver=carrito">
                Iniciar sesión para pedir <Icon name="chevron" size={17} />
              </Link>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}

export function CustomerAccount({ confirmedOrder }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState('orders');

  useEffect(() => {
    if (!customerSignedIn()) return;
    let active = true;
    shopApi('/account').then((value) => {
      if (active) setData(value);
    }).catch((err) => {
      if (!active) return;
      if (err.status === 401) {
        sessionStorage.removeItem(tokenKey);
        navigate('/clientes/acceso', { replace: true });
      } else {
        setError(err.message);
      }
    });
    return () => { active = false; };
  }, [navigate]);

  if (!customerSignedIn()) return <Navigate to="/clientes/acceso" replace />;

  function logout() {
    sessionStorage.removeItem(tokenKey);
    navigate('/catalogo');
  }

  return <PublicAccount data={data} error={error} confirmed={confirmedOrder}
    statuses={statusLabels} onLogout={logout} />;
}

export function StaffOrders() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api('/orders').then((data) => {
      if (active) setItems(data);
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, []);

  async function update(id, status) {
    setBusy(true);
    setError('');
    try {
      const saved = await api('/orders/' + id, { method: 'PATCH', body: { status } });
      setItems((current) => current.map((item) => item._id === id ? { ...item, status: saved.status } : item));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Pedidos para retiro</h1>
      <p className="muted">Confirma existencias antes de marcar un pedido como listo. Registra el cobro en Ventas al entregar.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!items && !error && <p role="status">Cargando…</p>}
      {items?.length === 0 && <p>Aún no hay pedidos.</p>}
      <ul className="shop-list">
        {items?.map((order) => (
          <li key={order._id}>
            <div>
              <strong>{order.customer?.name || 'Cliente'}</strong>
              <div>{dateTime(order.createdAt)} · {statusLabels[order.status]}</div>
              {order.customer?.phone && <div>{order.customer.phone}</div>}
              <div>{order.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}</div>
              <strong>{money(order.total)}</strong>
            </div>
            <div className="shop-quantity">
              {order.status === 'pending' && <button className="btn btn-primary" disabled={busy} onClick={() => update(order._id, 'ready')}>Marcar listo</button>}
              {order.status === 'ready' && <button className="btn btn-primary" disabled={busy} onClick={() => update(order._id, 'collected')}>Marcar entregado</button>}
              {['pending', 'ready'].includes(order.status) && <button className="btn btn-quiet" disabled={busy} onClick={() => update(order._id, 'cancelled')}>Cancelar pedido</button>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
