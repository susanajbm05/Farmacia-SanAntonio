import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useFeedback } from '../components/Feedback.jsx';
import { money } from '../format.js';
import ProductForm from '../components/ProductForm.jsx';
import Icon from '../components/Icon.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { productImageUrl } from '../imageUtils.js';

const DAY = 86400000;

const dateText = (d) =>
  d
    ? new Date(d).toLocaleDateString('es', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    : 'Sin fecha';

function expiryBadge(d) {
  if (!d) return null;
  const diff = new Date(d).getTime() - Date.now();
  if (diff < 0) return { kind: 'danger', text: 'Vencido' };
  if (diff <= 60 * DAY) return { kind: 'warn', text: 'Vence pronto' };
  return null;
}

function SortTh({ field, sort, onSort, num, children }) {
  const on = sort.field === field;
  return (
    <th className={num ? 'num' : ''} aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button className="sort-btn" onClick={() => onSort(field)}>
        {children}
        <span className={`sort-ind ${on ? 'on' : ''}`}>
          <Icon name={on && sort.dir === 'desc' ? 'down' : 'up'} size={14} />
        </span>
      </button>
    </th>
  );
}

export default function Products() {
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const isAdmin = user.role === 'admin';
  const [params, setParams] = useSearchParams();
  const filter = ['low', 'expiring'].includes(params.get('filter')) ? params.get('filter') : 'all';

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ field: 'name', dir: 'asc' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = cerrado, {} = nuevo, producto = editar
  const [alerts, setAlerts] = useState({ low: 0, expiring: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = new URLSearchParams({ page, limit: 15, sort: sort.field, dir: sort.dir });
      if (search.trim()) q.set('search', search.trim());
      if (filter !== 'all') q.set('filter', filter);
      const data = await api(`/products?${q}`);
      setItems(data.items);
      setPages(data.pages || 1);
      setTotal(data.total);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, filter, sort]);

  const loadAlerts = useCallback(async () => {
    try {
      const [low, expiring] = await Promise.all([
        api('/products/alerts/low-stock'),
        api('/products/alerts/expiring?days=60'),
      ]);
      setAlerts({ low: low.length, expiring: expiring.length });
    } catch {
      /* las alertas son informativas */
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  function toggleFilter(f) {
    setPage(1);
    setParams(filter === f ? {} : { filter: f });
  }

  function onSort(field) {
    setPage(1);
    setSort((s) => (s.field === field ? { field, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { field, dir: 'asc' }));
  }

  async function save(payload, photo) {
    const isEdit = !!(editing && editing._id);
    const saved = isEdit
      ? await api(`/products/${editing._id}`, { method: 'PUT', body: payload })
      : await api('/products', { method: 'POST', body: payload });

    // La foto va aparte; si falla, el producto ya quedó guardado y avisamos sin duplicarlo
    let photoError = '';
    try {
      if (photo.change === 'set') {
        await api(`/products/${saved._id}/image`, { method: 'PUT', body: { dataUrl: photo.data } });
      } else if (photo.change === 'remove') {
        await api(`/products/${saved._id}/image`, { method: 'DELETE' });
      }
    } catch (e) {
      photoError = e.message;
    }

    setEditing(null);
    if (photoError) toast(`Producto guardado, pero la foto no se pudo subir: ${photoError}`, 'error');
    else toast(isEdit ? 'Producto actualizado' : 'Producto agregado');
    load();
    loadAlerts();
  }

  async function deactivate(p) {
    const res = await confirm({
      title: 'Desactivar producto',
      message: `"${p.name}" dejará de aparecer en el catálogo y en las ventas. Podrás reactivarlo cuando quieras.`,
      confirmLabel: 'Desactivar',
      danger: true,
    });
    if (!res) return;
    try {
      await api(`/products/${p._id}`, { method: 'DELETE' });
      toast('Producto desactivado');
      load();
      loadAlerts();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function reactivate(p) {
    try {
      await api(`/products/${p._id}`, { method: 'PUT', body: { active: true } });
      toast('Producto reactivado');
      load();
      loadAlerts();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Productos</h1>
        {isAdmin && (
          <button className="btn btn-primary btn-icon" onClick={() => setEditing({})}>
            <Icon name="plus" size={18} />
            Agregar producto
          </button>
        )}
      </div>

      <section className="alerts" aria-label="Filtros rápidos">
        <button
          className={`alert-card ${alerts.low ? 'warn' : ''} ${filter === 'low' ? 'selected' : ''}`}
          aria-pressed={filter === 'low'}
          onClick={() => toggleFilter('low')}
        >
          <strong>{alerts.low}</strong>
          <span>{alerts.low === 1 ? 'producto con stock bajo' : 'productos con stock bajo'}</span>
        </button>
        <button
          className={`alert-card ${alerts.expiring ? 'danger' : ''} ${filter === 'expiring' ? 'selected' : ''}`}
          aria-pressed={filter === 'expiring'}
          onClick={() => toggleFilter('expiring')}
        >
          <strong>{alerts.expiring}</strong>
          <span>
            {alerts.expiring === 1 ? 'producto vencido o por vencer' : 'productos vencidos o por vencer'} en 60 días
          </span>
        </button>
      </section>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar por nombre"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          aria-label="Buscar productos"
        />
        {filter !== 'all' && (
          <button className="chip on" onClick={() => toggleFilter(filter)}>
            {filter === 'low' ? 'Solo stock bajo' : 'Solo por vencer'}: quitar filtro
          </button>
        )}
        <span className="muted">{total} {total === 1 ? 'producto' : 'productos'}</span>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <SortTh field="name" sort={sort} onSort={onSort}>Producto</SortTh>
              <SortTh field="category" sort={sort} onSort={onSort}>Categoría</SortTh>
              <SortTh field="price" sort={sort} onSort={onSort} num>Precio</SortTh>
              <SortTh field="stock" sort={sort} onSort={onSort} num>Stock</SortTh>
              <SortTh field="expiresAt" sort={sort} onSort={onSort}>Vencimiento</SortTh>
              {isAdmin && <th aria-label="Acciones" />}
            </tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const low = p.stock <= p.minStock;
              const exp = expiryBadge(p.expiresAt);
              return (
                <tr key={p._id} className={p.active ? '' : 'row-off'}>
                  <td>
                    <div className="name-cell">
                      <ProductImage key={productImageUrl(p) || p._id} src={productImageUrl(p)} size="thumb" />
                      <span>
                        <span className="strong">{p.name}</span>
                        {p.requiresPrescription && <span className="badge muted">Con receta</span>}
                      </span>
                    </div>
                  </td>
                  <td>{p.category}</td>
                  <td className="num">{money(p.price)}</td>
                  <td className="num">
                    {p.stock}
                    {low && p.active && <span className="badge warn">Bajo</span>}
                  </td>
                  <td>
                    {dateText(p.expiresAt)}
                    {exp && <span className={`badge ${exp.kind}`}>{exp.text}</span>}
                  </td>
                  {isAdmin && (
                    <td className="actions">
                      {p.active ? (
                        <>
                          <button className="btn btn-quiet" onClick={() => setEditing(p)}>Editar</button>
                          <button className="btn btn-quiet danger-text" onClick={() => deactivate(p)}>Desactivar</button>
                        </>
                      ) : (
                        <>
                          <span className="badge muted">Inactivo</span>
                          <button className="btn btn-quiet" onClick={() => reactivate(p)}>Reactivar</button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {loading && items.length === 0 && <ListSkeleton />}
        {!loading && items.length === 0 && (
          <p className="empty">
            {search || filter !== 'all'
              ? 'No hay productos que coincidan con la búsqueda o el filtro.'
              : 'Todavía no hay productos. Usa "Agregar producto" para registrar el primero.'}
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

      {editing && (
        <ProductForm
          product={editing._id ? editing : null}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
    </>
  );
}
