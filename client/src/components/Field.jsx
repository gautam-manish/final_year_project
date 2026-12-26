import { useId } from 'react';
import { ErrorText } from './ErrorText.jsx';

const BOX =
  'rounded border bg-paper px-2.5 text-ink disabled:bg-ground disabled:text-muted max-md:text-base';

// Dates and times have a fixed length, so their boxes do too.
const WIDTHS = { time: 'w-36', 'datetime-local': 'w-60' };

// One labelled input with its hint and its error. `as` can also be "select" or "textarea".
// `before` and `unit` are words beside a short number, like "Rs" and "minutes".
export function Field({
  label,
  hint,
  error,
  before,
  unit,
  as: Input = 'input',
  children,
  className = '',
  ...rest
}) {
  const id = useId();
  const height = Input === 'textarea' ? 'min-h-24 py-2' : 'h-10';
  const width = before || unit ? 'w-28' : (WIDTHS[rest.type] ?? 'w-full');
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <div className="flex items-center gap-2">
        {before && <span className="shrink-0 text-muted">{before}</span>}
        <Input
          id={id}
          className={`${BOX} ${height} ${width} ${error ? 'border-danger' : 'border-edge'}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          {...rest}
        >
          {children}
        </Input>
        {unit && <span className="shrink-0 text-muted">{unit}</span>}
      </div>
      {error && <ErrorText id={`${id}-note`}>{error}</ErrorText>}
      {hint && !error && (
        <p id={`${id}-note`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

// A tick box with its words beside it.
export function CheckBox({ label, hint, ...rest }) {
  return (
    <label className="flex items-start gap-2.5">
      <input type="checkbox" className="mt-0.5 size-4.5 shrink-0 accent-brand" {...rest} />
      <span>
        {label}
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}
