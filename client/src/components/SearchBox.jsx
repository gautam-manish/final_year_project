import { useEffect, useState } from 'react';

// Tells the page what to search for once the typing rests for a moment.
export function SearchBox({ label, onSearch }) {
  const [text, setText] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text, onSearch]);

  return (
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={text}
      onChange={(event) => setText(event.target.value)}
      className="mb-4 h-10 w-full max-w-sm rounded border border-edge bg-paper px-2.5 placeholder:text-muted"
    />
  );
}
