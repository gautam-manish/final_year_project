import { useEffect, useId, useRef } from 'react';

// The browser's own <dialog>: it keeps the keyboard inside, closes with Escape and
// gives the focus back to the button that opened it.
export function Dialog({ title, onClose, children, wide = false }) {
  const dialog = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function closeOnEscape(event) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      onCancel={closeOnEscape}
      aria-labelledby={titleId}
      className={`m-auto w-[calc(100%-2rem)] rounded bg-paper p-6 text-ink shadow-xl ${wide ? 'max-w-2xl' : 'max-w-md'}`}
    >
      <h2 id={titleId} className="mb-5 text-xl font-semibold">{title}</h2>
      {children}
    </dialog>
  );
}
