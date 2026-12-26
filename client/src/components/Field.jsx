import { useId } from 'react';

const BOX = 'w-full rounded border bg-paper px-2.5 text-ink disabled:bg-ground disabled:text-muted';

// One labelled input with its hint and its error. `as` can also be "select" or "textarea".
export function Field({ label, hint, error, unit, as: Input = 'input', children, className = '', ...rest }) {
  const id = useId();
  const height = Input === 'textarea' ? 'min-h-24 py-2' : 'h-10';
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">{label}</label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          className={`${BOX} ${height} ${error ? 'border-danger' : 'border-edge'}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          {...rest}
        >
          {children}
        </Input>
        {unit && <span className="shrink-0 text-muted">{unit}</span>}
      </div>
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-danger' : 'text-muted'}`}>{error || hint}</p>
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
