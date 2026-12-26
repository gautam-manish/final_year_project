import { Button } from '../components/Button.jsx';
import { ErrorText } from '../components/ErrorText.jsx';

const BOX = 'h-10 rounded border bg-paper px-2.5';

// Lines of "which part, how many". `lines` is [{ part: id, quantity: text }].
export function PartLines({ lines, parts, errors, onChange }) {
  function changeLine(index, change) {
    onChange(lines.map((line, i) => (i === index ? { ...line, ...change } : line)));
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 font-medium">Parts</legend>
      {lines.length === 0 && <p className="mb-2 text-muted">No parts needed.</p>}
      {lines.map((line, index) => {
        const error = errors[`parts.${index}.part`] ?? errors[`parts.${index}.quantity`];
        const border = error ? 'border-danger' : 'border-edge';
        return (
          <div key={index} className="mb-2">
            <div className="flex gap-2">
              <select
                aria-label={`Part ${index + 1}`}
                className={`${BOX} ${border} min-w-0 flex-1`}
                value={line.part}
                onChange={(event) => changeLine(index, { part: event.target.value })}
              >
                <option value="">Choose a part</option>
                {parts.map((part) => (
                  <option key={part._id} value={part._id}>
                    {part.name} ({part.unit})
                  </option>
                ))}
              </select>
              <input
                aria-label={`How many of part ${index + 1}`}
                className={`${BOX} ${border} w-16 text-right`}
                inputMode="numeric"
                value={line.quantity}
                onChange={(event) => changeLine(index, { quantity: event.target.value })}
              />
              <Button
                aria-label={`Remove part ${index + 1}`}
                onClick={() => onChange(lines.filter((_, i) => i !== index))}
              >
                Remove
              </Button>
            </div>
            {error && <ErrorText>{error}</ErrorText>}
          </div>
        );
      })}
      {errors.parts && <ErrorText>{errors.parts}</ErrorText>}
      <Button onClick={() => onChange([...lines, { part: '', quantity: '1' }])}>Add a part</Button>
    </fieldset>
  );
}
