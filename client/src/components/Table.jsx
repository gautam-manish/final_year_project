// A ruled table. A column is { title, cell: (row) => ..., right, office }:
// `right` is for numbers, `office` columns are left out on a phone.
export function Table({ columns, rows, empty, label }) {
  if (rows.length === 0) {
    return <div className="border-y border-line bg-paper px-4 py-10 text-muted">{empty}</div>;
  }
  return (
    <div className="overflow-x-auto border-y border-line bg-paper">
      <table className="w-full border-collapse" aria-label={label}>
        <thead>
          <tr className="border-b border-line text-sm text-muted">
            {columns.map((column) => (
              <th key={column.title} scope="col" className={`py-2 font-medium ${place(column)}`}>
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row._id} className="border-b border-line last:border-0 hover:bg-ground">
              {columns.map((column) => (
                <td key={column.title} className={`py-2.5 align-baseline ${place(column)}`}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function place({ right, office }) {
  return `px-4 ${right ? 'text-right whitespace-nowrap' : 'text-left'} ${office ? 'hidden md:table-cell' : ''}`;
}
