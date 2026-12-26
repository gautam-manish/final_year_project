import { Link } from 'react-router';

// The plain name of a page, with its buttons on the right. `back` is { to, label }.
export function PageHeader({ title, note, back, children }) {
  return (
    <header className="mb-5">
      {back && (
        <Link to={back.to} className="link mb-1 inline-block text-muted">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-[1.625rem] leading-tight font-semibold">{title}</h1>
          {note && <p className="mt-1 text-muted">{note}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </header>
  );
}
