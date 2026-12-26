import { useState } from 'react';
import { Button } from './Button.jsx';
import { Dialog } from './Dialog.jsx';

// Asks before something that cannot be taken back. `onConfirm` may fail: the reason is shown here.
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  look = 'danger',
  onConfirm,
  onClose,
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } catch (error) {
      setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      {message && (
        <p role="alert" className="mt-3 text-danger">
          {message}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onClose}>Go back</Button>
        <Button look={look} busy={busy} onClick={confirm}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
