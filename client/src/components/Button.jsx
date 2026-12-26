import { Link } from 'react-router';

const LOOKS = {
  main: 'bg-brand text-paper border-brand hover:bg-brand-dark',
  plain: 'bg-paper text-ink border-edge hover:bg-ground',
  danger: 'bg-paper text-danger border-danger hover:bg-ground',
};
const SIZES = {
  normal: 'min-h-9 px-3.5 py-1.5',
  // For the mechanic's phone: easy to hit with a dirty thumb.
  large: 'min-h-14 w-full px-5 py-3 text-lg',
};

// A button, or a link that looks like one when `to` is given.
export function Button({
  look = 'plain',
  size = 'normal',
  busy = false,
  to,
  className = '',
  children,
  ...rest
}) {
  const classes = `inline-flex items-center justify-center rounded border text-center font-medium
    disabled:cursor-not-allowed disabled:opacity-60 ${LOOKS[look]} ${SIZES[size]} ${className}`;

  if (to)
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  return (
    <button type="button" className={classes} {...rest} disabled={busy || rest.disabled}>
      {busy ? 'Please wait…' : children}
    </button>
  );
}
