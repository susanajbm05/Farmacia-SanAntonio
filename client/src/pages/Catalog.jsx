import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { addToCart, customerSignedIn, readCart } from './Shop.jsx';
import { api } from '../api.js';
import { money } from '../format.js';
import { NOMBRE_FARMACIA, SUBTITULO } from '../config.js';
import Logo from '../components/Logo.jsx';
import Icon from '../components/Icon.jsx';
import Modal from '../components/Modal.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { GridSkeleton } from '../components/Skeleton.jsx';

const LEVELS = {
  ok: { text: 'Disponible', cls: 'yes' },
  low: { text: 'Pocas unidades', cls: 'low' },
  out: { text: 'Agotado', cls: 'no' },
};
const RANK = { ok: 0, low: 1, out: 2 };

const AVAILABILITY = [
  { id: 'all', label: 'Todos' },
  { id: 'in', label: 'Disponibles' },
  { id: 'low', label: 'Pocas unidades' },
];

const byName = (a, b) => a.name.localeCompare(b.name, 'es');
const SORTS = {
  name: { label: 'Nombre (A a Z)', fn: byName },
  'price-asc': { label: 'Precio: menor a mayor', fn: (a, b) => a.price - b.price || byName(a, b) },
  'price-desc': { label: 'Precio: mayor a menor', fn: (a, b) => b.price - a.price || byName(a, b) },
  avail: { label: 'Disponibles primero', fn: (a, b) => RANK[a.level] - RANK[b.level] || byName(a, b) },
};

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState('all');
  const [sort, setSort] = useState('name');
  const [view, setView] = useState('grid');
  const [selected, setSelected] = useState(null);
  const [cart, setCart] = useState(readCart);
  const cartCount = cart.items.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    api('/public/products')
      .then(setProducts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const counts = {};
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return Object.keys(counts)
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map((name) => ({ name, count: counts[name] }));
  }, [products]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (category && p.category !== category) return false;
        if (availability === 'in' && p.level === 'out') return false;
        if (availability === 'low' && p.level !== 'low') return false;
        return !q || p.name.toLowerCase().includes(q);
      })
      .sort(SORTS[sort].fn);
  }, [products, search, category, availability, sort]);

  const inStock = products.filter((p) => p.level !== 'out').length;
  const hasFilters = search || category || availability !== 'all';
  const clear = () => {
    setSearch('');
    setCategory('');
    setAvailability('all');
  };

  // Navegar entre productos desde la vista de detalle
  const idx = selected ? visible.findIndex((p) => p.id === selected.id) : -1;
  const go = useCallback(
    (delta) => {
      if (!visible.length) return;
      setSelected(visible[(idx + delta + visible.length) % visible.length]);
    },
    [visible, idx]
  );

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, go]);

  return (
    <div className="cat-page">
           <header className="cat-hero">
        <span className="ring ring-1" aria-hidden="true" />
        <div className="shell cat-hero-in">
          <div className="cat-top">
            <Link to="/" className="brand-lockup storefront-catalog-brand" aria-label="Volver al inicio de la farmacia">
              <Logo size={46} />
              <div>
                <div className="brand-name">{NOMBRE_FARMACIA}</div>
                <div className="small brand-tag">{SUBTITULO}</div>
              </div>
            </Link>
            <nav className="shop-nav" aria-label="Accesos">
              <Link to="/carrito" className="staff-link storefront-cart-link">
                <Icon name="cart" size={19} /> Carrito <span>{cartCount}</span>
              </Link>
              <Link to={customerSignedIn() ? '/mi-cuenta' : '/clientes/acceso'} className="staff-link">
                {customerSignedIn() ? 'Mi cuenta' : 'Acceso de clientes'}
              </Link>
              <Link to="/admin" className="staff-link">Acceso del personal</Link>
            </nav>
          </div>

          <div className="cat-hero-row">
            <h1>Consulta precios y disponibilidad</h1>
            {!loading && products.length > 0 && (
              <div className="hero-stats">
                <span className="hero-stat">{products.length} productos</span>
                <span className="hero-stat">{inStock} disponibles ahora</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="shell cat-main">
                <section className="cat-toolbar" aria-label="Buscar y filtrar">
          <div className="toolbar-top">
            <div className="search-wrap">
              <span className="search-icon"><Icon name="search" size={20} /></span>
              <input
                type="text"
                inputMode="search"
                placeholder="Busca un medicamento por su nombre"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar medicamento"
              />
              {search && (
                <button className="icon-btn search-clear" onClick={() => setSearch('')} aria-label="Borrar búsqueda">
                  <Icon name="x" size={18} />
                </button>
              )}
            </div>
            <label className="sort-label">
              <span className="visually-hidden">Ordenar por</span>
              <select className="select-inline" value={sort} onChange={(e) => setSort(e.target.value)}>
                {Object.entries(SORTS).map(([id, s]) => (
                  <option key={id} value={id}>{s.label}</option>
                ))}
              </select>
            </label>
            <div className="view-toggle" role="group" aria-label="Tipo de vista">
              <button className={`view-btn ${view === 'grid' ? 'on' : ''}`} aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label="Vista de cuadrícula">
                <Icon name="grid" size={18} />
              </button>
              <button className={`view-btn ${view === 'list' ? 'on' : ''}`} aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="Vista de lista">
                <Icon name="list" size={18} />
              </button>
            </div>
          </div>

          <div className="toolbar-bottom">
            <div className="chips-scroll" role="group" aria-label="Categoría">
              <button className={`chip ${category === '' ? 'on' : ''}`} aria-pressed={category === ''} onClick={() => setCategory('')}>
                Todas
              </button>
              {categories.map((c) => (
                <button
                  key={c.name}
                  className={`chip ${category === c.name ? 'on' : ''}`}
                  aria-pressed={category === c.name}
                  onClick={() => setCategory(category === c.name ? '' : c.name)}
                >
                  {c.name}
                  <span className="chip-count">{c.count}</span>
                </button>
              ))}
            </div>
            <div className="seg-mini" role="group" aria-label="Disponibilidad">
              {AVAILABILITY.map((a) => (
                <button
                  key={a.id}
                  className={`seg-mini-btn ${availability === a.id ? 'on' : ''}`}
                  aria-pressed={availability === a.id}
                  onClick={() => setAvailability(a.id)}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {error && <p className="form-error" role="alert">{error}</p>}
        {loading && <GridSkeleton />}

        {!loading && !error && products.length > 0 && (
          <p className="muted small count-line" aria-live="polite">
            {visible.length} {visible.length === 1 ? 'producto' : 'productos'}
            {hasFilters && (
              <>
                {' '}
                <button className="link-btn" onClick={clear}>Limpiar filtros</button>
              </>
            )}
          </p>
        )}

        <ul className={`grid-products ${view === 'list' ? 'list' : ''}`}>
          {visible.map((p) => {
            const lv = LEVELS[p.level];
            return (
              <li key={p.id}>
                <button className={`pcard ${p.level === 'out' ? 'out' : ''}`} onClick={() => setSelected(p)}>
                  <span className="pcard-media">
                    <ProductImage key={p.image || p.id} src={p.image} />
                    <span className={`pill ${lv.cls}`}><i aria-hidden="true" />{lv.text}</span>
                  </span>
                  <span className="pcard-body">
                    <span className="tag">{p.category}</span>
                    <span className="pcard-name">{p.name}</span>
                    <span className="pcard-foot">
                      <span className="price">{money(p.price)}</span>
                      <span className="go-chip" aria-hidden="true"><Icon name="chevron" size={16} /></span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {!loading && !error && visible.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon"><Icon name="search" size={30} /></div>
            <p className="strong">
              {products.length === 0 ? 'El catálogo aún no tiene productos.' : 'No encontramos ese producto.'}
            </p>
            {products.length > 0 && (
              <>
                <p className="muted">Prueba con otro nombre o pregunta en el mostrador.</p>
                {hasFilters && <button className="btn btn-primary" onClick={clear}>Limpiar filtros</button>}
              </>
            )}
          </div>
        )}

        <footer className="cat-footer">
          <div>
            <strong>{NOMBRE_FARMACIA}</strong>
            <span className="muted">. {SUBTITULO}</span>
          </div>
          <p className="muted small">
            Precios y disponibilidad pueden cambiar durante el día. Confirma en el mostrador antes de ir.
          </p>
        </footer>
      </div>

      {selected && (
        <Modal className="product-detail" onClose={() => setSelected(null)}>
          <button className="icon-btn detail-close" onClick={() => setSelected(null)} aria-label="Cerrar">
            <Icon name="x" size={20} />
          </button>
          <div className="detail">
            <div className="detail-media">
              <ProductImage key={selected.image || selected.id} src={selected.image} alt={selected.name} size="large" />
            </div>
            <div className="detail-info">
              <span className="tag">{selected.category}</span>
              <h2>{selected.name}</h2>
              <p className="price big">{money(selected.price)}</p>
              <span className={`pill big ${LEVELS[selected.level].cls}`}>
                <i aria-hidden="true" />
                {LEVELS[selected.level].text}
              </span>
              {selected.level === 'low' && (
                <p className="muted small">Quedan pocas unidades. Te recomendamos confirmar en el mostrador.</p>
              )}
              {selected.level === 'out' && (
                <p className="muted small">Por ahora no tenemos este producto. Pregunta en el mostrador por alternativas.</p>
              )}
              {selected.unit && (
                <p className="detail-row"><span className="muted">Se vende por</span> <strong>{selected.unit}</strong></p>
              )}
              {selected.requiresPrescription && <p className="rx">Requiere receta médica</p>}
              {selected.description && <p className="detail-desc">{selected.description}</p>}
              <p className="hint">Precio y disponibilidad pueden cambiar durante el día.</p>
              {selected.available && !selected.requiresPrescription && (
                <button className="btn btn-primary" onClick={() => {
                  setCart(addToCart(selected));
                  setSelected(null);
                }}>Agregar al carrito</button>
              )}

              {idx >= 0 && visible.length > 1 && (
                <div className="detail-nav">
                  <button className="btn btn-quiet btn-icon" onClick={() => go(-1)}>
                    <Icon name="left" size={18} />
                    Anterior
                  </button>
                  <span className="muted small">{idx + 1} de {visible.length}</span>
                  <button className="btn btn-quiet btn-icon" onClick={() => go(1)}>
                    Siguiente
                    <Icon name="chevron" size={18} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
