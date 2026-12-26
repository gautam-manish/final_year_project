import { useEffect, useId, useState } from 'react';

// Tells the page what to search for once the typing rests for a moment.
export function SearchBox({ label, onSearch }) {
  const [text, setText] = useState('');
  const id = useId();

  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <div className="mb-4 w-full max-w-sm">
      <label htmlFor={id} className="sr-only">
        Search: {label}
      </label>
      <input
        id={id}
        type="search"
        placeholder={label}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-10 w-full rounded border border-edge bg-paper px-2.5 placeholder:text-muted"
      />
    </div>
  );
}
