import { Button } from './Button.jsx';

// The end of every form: what went wrong, then the buttons.
export function FormActions({ form, saveLabel, onCancel }) {
  return (
    <div className="mt-6">
      {form.message && <p role="alert" className="mb-3 text-danger">{form.message}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button type="submit" look="main" busy={form.saving}>{saveLabel}</Button>
      </div>
    </div>
  );
}
