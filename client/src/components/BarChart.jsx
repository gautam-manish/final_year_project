// A small chart with one lying bar for each row: [{ name, value, highlighted }].
// Every bar starts at zero and carries its number, so no axis is needed.
export function BarChart({ title, unit, rows }) {
  const longest = Math.max(...rows.map((row) => row.value), 1);
  return (
    <figure>
      <figcaption className="mb-2 font-medium">
        {title} <span className="font-normal text-muted">({unit})</span>
      </figcaption>
      <ul className="space-y-1.5">
        {rows.map(({ name, value, highlighted }) => (
          <li
            key={name}
            className="grid grid-cols-[6rem_1fr] items-center gap-3 text-sm"
            title={`${name}: ${value} ${unit}`}
          >
            <span className={highlighted ? 'font-medium' : 'text-muted'}>{name}</span>
            <span className="flex items-center gap-2 border-l border-edge">
              {/* 3rem stay free, so the number has room after the longest bar too. */}
              <span
                className={`h-4 rounded-r ${highlighted ? 'bg-brand' : 'bg-edge/60'}`}
                style={{ width: `calc((100% - 3rem) * ${value / longest})` }}
              />
              <span className={`whitespace-nowrap ${highlighted ? 'font-medium' : ''}`}>{value}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
