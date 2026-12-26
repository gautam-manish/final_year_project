// An on/off switch that also says its state in a word.
export function Switch({ label, on, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className="inline-flex items-center gap-2 rounded"
    >
      <span
        className={`flex h-5 w-9 items-center rounded border p-0.5 ${on ? 'justify-end border-brand bg-brand' : 'border-edge bg-ground'}`}
      >
        <span className={`h-full w-3.5 rounded-[2px] ${on ? 'bg-paper' : 'bg-edge'}`} />
      </span>
      <span className={on ? '' : 'text-muted'}>{on ? 'Yes' : 'No'}</span>
    </button>
  );
}
