import { Button } from './Button.jsx';

// The end of every form: what went wrong, then the buttons. `large` is for the mechanic's phone.
export function FormActions({ form, saveLabel, onCancel, large = false }) {
  const size = large ? 'large' : 'normal';
  return (
    <div className="mt-6">
      {form.message && (
        <p role="alert" className="mb-3 text-danger">
          {form.message}
        </p>
      )}
      <div className={large ? 'flex flex-col-reverse gap-3' : 'flex justify-end gap-2'}>
        {onCancel && (
          <Button size={size} onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" look="main" size={size} busy={form.saving}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
