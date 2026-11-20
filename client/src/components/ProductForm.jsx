import { useEffect, useRef, useState } from 'react';
import { CATEGORIAS } from '../config.js';
import { fileToResizedDataUrl, productImageUrl } from '../imageUtils.js';
import Icon from './Icon.jsx';

const empty = {
  name: '',
  category: '',
  price: '',
  stock: '',
  minStock: 5,
  expiresAt: '',
  requiresPrescription: false,
  description: '',
};

export default function ProductForm({ product, onClose, onSave }) {
  const ref = useRef(null);
  const [form, setForm] = useState(() =>
    product
      ? {
          ...empty,
          name: product.name,
          category: product.category || '',
          price: product.price,
          stock: product.stock,
          minStock: product.minStock,
          expiresAt: product.expiresAt ? product.expiresAt.slice(0, 10) : '',
          requiresPrescription: !!product.requiresPrescription,
          description: product.description || '',
        }
      : empty
  );
  // change: 'none' | 'set' | 'remove'
  const [photo, setPhoto] = useState({ preview: productImageUrl(product), change: 'none', data: null });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  // Si un producto antiguo tiene una categoría fuera de la lista, la conservamos como opción
  const categories =
    form.category && !CATEGORIAS.includes(form.category) ? [form.category, ...CATEGORIAS] : CATEGORIAS;

  const set = (key) => (e) =>
    setForm((f) => ({
      ...f,
      [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }));

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      const data = await fileToResizedDataUrl(file);
      setPhoto({ preview: data, change: 'set', data });
    } catch (err) {
      setError(err.message);
    }
  }

  const removePhoto = () => setPhoto({ preview: null, change: product?.imageUpdatedAt ? 'remove' : 'none', data: null });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSave(
        {
          name: form.name.trim(),
          category: form.category,
          price: Number(form.price),
          stock: Number(form.stock),
          minStock: Number(form.minStock),
          expiresAt: form.expiresAt || null,
          requiresPrescription: form.requiresPrescription,
          description: form.description.trim(),
        },
        { change: photo.change, data: photo.data }
      );
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={submit}>
        <h2>{product ? 'Editar producto' : 'Nuevo producto'}</h2>

        <div className="grid-2">
          <label className="field span-2">
            <span>Nombre</span>
            <input value={form.name} onChange={set('name')} required autoFocus />
          </label>
          <label className="field span-2">
            <span>Categoría</span>
            <select value={form.category} onChange={set('category')} required>
              <option value="">Selecciona una categoría</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Precio de venta</span>
            <input type="number" min="0" step="0.01" value={form.price} onChange={set('price')} required />
          </label>
          <label className="field">
            <span>Unidades en stock</span>
            <input type="number" min="0" step="1" value={form.stock} onChange={set('stock')} required />
          </label>
          <label className="field">
            <span>Avisar cuando queden</span>
            <input type="number" min="0" step="1" value={form.minStock} onChange={set('minStock')} />
          </label>
          <label className="field">
            <span>Fecha de vencimiento</span>
            <input type="date" value={form.expiresAt} onChange={set('expiresAt')} />
          </label>

          <div className="field span-2">
            <span>Foto del producto (opcional)</span>
            <div className="photo-row">
              <div className="photo-preview">
                {photo.preview ? <img src={photo.preview} alt="Vista previa de la foto" /> : <Icon name="pill" size={30} />}
              </div>
              <div className="photo-actions">
                <div className="photo-buttons">
                  <label className="btn btn-quiet file-btn">
                    {photo.preview ? 'Cambiar foto' : 'Elegir foto'}
                    <input type="file" accept="image/*" className="visually-hidden-input" onChange={onPhoto} />
                  </label>
                  {photo.preview && (
                    <button type="button" className="btn btn-quiet danger-text" onClick={removePhoto}>
                      Quitar foto
                    </button>
                  )}
                </div>
                <p className="hint">Se ajusta sola al tamaño correcto. Funciona mejor una foto cuadrada con fondo claro.</p>
              </div>
            </div>
          </div>

          <label className="field span-2">
            <span>Descripción para el catálogo (opcional)</span>
            <textarea
              rows="3"
              maxLength={600}
              value={form.description}
              onChange={set('description')}
              placeholder="Ej. Presentación, contenido o indicaciones generales"
            />
          </label>

          <label className="check span-2">
            <input type="checkbox" checked={form.requiresPrescription} onChange={set('requiresPrescription')} />
            <span>Requiere receta médica</span>
          </label>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar producto'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
