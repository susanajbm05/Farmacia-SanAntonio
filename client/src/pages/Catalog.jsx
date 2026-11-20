import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { money } from '../format.js';
import { NOMBRE_FARMACIA, SUBTITULO } from '../config.js';
import Logo from '../components/Logo.jsx';
import Modal from '../components/Modal.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { GridSkeleton } from '../components/Skeleton.jsx';

const LEVELS = {
  ok: { text: 'Disponible', cls: 'yes' },
  low: { text: 'Pocas unidades', cls: 'low' },
  out: { text: 'Agotado', cls: 'no' },
};

const AVAILABILITY = [
  { id: 'all', label: 'Todos' },
  { id: 'in', label: 'Disponibles' },
  { id: 'low', label: 'Pocas unidades' },
];

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState('all');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api('/public/products')
      .then(setProducts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'es')),
    [products]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category && p.category !== category) return false;
      if (availability === 'in' && p.level === 'out') return false;
      if (availability === 'low' && p.level !== 'low') return false;
      return !q || p.name.toLowerCase().includes(q);
    });
  }, [products, search, category, availability]);

  const hasFilters = search || category || availability !== 'all';
  const clear = () => {
    setSearch('');
    setCategory('');
    setAvailability('all');
  };

  return (
    <div className="shell catalog">
      <header className="catalog-head">
        <div className="brand-lockup">
          <Logo size={64} />
          <div>
            <div className="brand-name">{NOMBRE_FARMACIA}</div>
            <div className="muted small">{SUBTITULO}</div>
          </div>
        </div>
        <Link to="/admin" className="staff-link">Acceso del personal</Link>
      </header>

      <div className="rule-cross" aria-hidden="true"><span className="cross" /></div>

      <section className="catalog-hero">
        <h1>Consulta precios y disponibilidad</h1>
        <input
          type="search"
          className="big-search"
          placeholder="Busca un medicamento por su nombre"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Buscar medicamento"
        />

        <div className="filter-groups">
          <div className="chips" role="group" aria-label="Categoría">
            <button className={`chip ${category === '' ? 'on' : ''}`} onClick={() => setCategory('')}>
              Todas las categorías
            </button>
            {categories.map((c) => (
              <button
                key={c}
                className={`chip ${category === c ? 'on' : ''}`}
                aria-pressed={category === c}
                onClick={() => setCategory(category === c ? '' : c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Disponibilidad">
            {AVAILABILITY.map((a) => (
              <button
                key={a.id}
                className={`chip chip-alt ${availability === a.id ? 'on' : ''}`}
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

      <ul className="grid-products">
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
                  <span className="pcard-name">{p.name}</span>
                  <span className="muted small">{p.category}</span>
                  <span className="price">{money(p.price)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {!loading && !error && visible.length === 0 && (
        <p className="empty">
          {products.length === 0
            ? 'El catálogo aún no tiene productos.'
            : 'No encontramos ese producto. Prueba con otro nombre o pregunta en el mostrador.'}
        </p>
      )}

      <p className="fineprint">
        Precios y disponibilidad pueden cambiar durante el día. Confirma en el mostrador antes de ir.
      </p>

      {selected && (
        <Modal className="product-detail" onClose={() => setSelected(null)}>
          <div className="detail">
            <div className="detail-media">
              <ProductImage key={selected.image || selected.id} src={selected.image} alt={selected.name} size="large" />
            </div>
            <div className="detail-info">
              <p className="muted small">{selected.category}</p>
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
              {selected.requiresPrescription && (
                <p className="rx">Requiere receta médica</p>
              )}
              {selected.description && <p className="detail-desc">{selected.description}</p>}
              <p className="hint">Precio y disponibilidad pueden cambiar durante el día.</p>
              <div className="modal-actions">
                <button className="btn btn-primary" onClick={() => setSelected(null)}>Cerrar</button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
