import { Button } from './Button.jsx';

// Shows the right thing for a useLoad() result: loading, a problem, or the page itself.
export function Loaded({ from, children }) {
  const { data, error, reload } = from;

  if (data) {
    return (
      <>
        {error && (
          <p role="alert" className="mb-4 rounded border border-amber bg-amber-soft px-3 py-2">
            This page could not be brought up to date. {error.message}
          </p>
        )}
        {children(data)}
      </>
    );
  }
  if (error) {
    return (
      <div role="alert" className="border-y border-line bg-paper px-4 py-10">
        <p className="font-medium">This could not be loaded.</p>
        <p className="mt-1 mb-4 text-muted">{error.message}</p>
        <Button onClick={reload}>Try again</Button>
      </div>
    );
  }
  return (
    <p role="status" className="appear-late px-4 py-10 text-muted">
      Loading…
    </p>
  );
}
