import { useEffect, useRef } from 'react';

export default function Modal({ title, onClose, children, wide = false, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? 'modal-wide' : ''} ${className}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {title && <h2>{title}</h2>}
      {children}
    </dialog>
  );
}
