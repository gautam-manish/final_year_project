// A ruled strip of short facts: [['Phone', '98…'], ...]. Empty facts are left out.
export function Facts({ facts }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-4 border-y border-line bg-paper px-4 py-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:gap-x-12">
      {facts.filter(([, value]) => value !== undefined && value !== null && value !== '').map(([name, value]) => (
        <div key={name}>
          <dt className="text-sm text-muted">{name}</dt>
          <dd className="mt-0.5 font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
