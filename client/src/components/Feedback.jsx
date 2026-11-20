import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import Icon from './Icon.jsx';

const FeedbackContext = createContext(null);
export const useFeedback = () => useContext(FeedbackContext);

function ConfirmDialog({ options, onResult }) {
  const [reason, setReason] = useState('');
  const { title, message, confirmLabel = 'Confirmar', danger = false, askReason = false } = options;

  return (
    <Modal title={title} onClose={() => onResult(null)}>
      <p className="muted">{message}</p>
      {askReason && (
        <label className="field">
          <span>Motivo (opcional)</span>
          <input value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
        </label>
      )}
      <div className="modal-actions">
        <button type="button" className="btn btn-quiet" onClick={() => onResult(null)}>
          Cancelar
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={() => onResult({ reason: reason.trim() })}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/*
 * toast(mensaje, 'ok' | 'error')  -> aviso que desaparece solo
 * confirm({ title, message, confirmLabel, danger, askReason }) -> promesa:
 *    null si cancela, o { reason } si confirma
 */
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const nextId = useRef(0);

  const toast = useCallback((message, type = 'ok') => {
    const id = ++nextId.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const confirm = useCallback(
    (options) => new Promise((resolve) => setDialog({ options, resolve })),
    []
  );

  function finish(result) {
    dialog.resolve(result);
    setDialog(null);
  }

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}
      {dialog && <ConfirmDialog options={dialog.options} onResult={finish} />}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <Icon name={t.type === 'error' ? 'alert' : 'check'} size={18} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}
