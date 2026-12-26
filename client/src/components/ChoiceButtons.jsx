import { useId } from 'react';

// A few choices side by side, of which one is chosen. `choices` is [[value, words], ...].
export function ChoiceButtons({ label, choices, value, onChange }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map(([choice, words]) => (
          <label
            key={choice}
            className={`flex min-h-10 cursor-pointer items-center gap-2 rounded border px-3 has-focus-visible:outline-2
              has-focus-visible:outline-offset-2 has-focus-visible:outline-brand
              ${choice === value ? 'border-brand bg-brand-soft font-medium' : 'border-edge bg-paper'}`}
          >
            <input
              type="radio"
              name={name}
              checked={choice === value}
              onChange={() => onChange(choice)}
              className="accent-brand"
            />
            {words}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
