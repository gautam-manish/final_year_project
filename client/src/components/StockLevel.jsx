// Says in a word whether a part must be bought. The bar shows what is free against the
// reorder level: the small line in the middle is the level itself.
export function StockLevel({ part }) {
  const { available, reorderLevel } = part;
  const low = available <= reorderLevel;
  const word = available <= 0 ? 'None left' : low ? 'Low' : 'Enough';
  const color = available <= 0 ? 'text-danger' : low ? 'text-amber' : 'text-muted';
  const share = Math.min(100, (available / Math.max(1, reorderLevel * 2)) * 100);

  return (
    <span className={`flex items-center gap-2.5 ${color}`}>
      <span aria-hidden="true" className="relative h-1.5 w-16 bg-line">
        <span className="absolute inset-y-0 left-0 bg-current" style={{ width: `${share}%` }} />
        <span className="absolute -inset-y-0.5 left-1/2 w-px bg-ink" />
      </span>
      {word}
    </span>
  );
}
