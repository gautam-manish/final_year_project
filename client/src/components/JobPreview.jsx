import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { formatMinutes, formatMoney } from '../format.js';
import { readyRange } from '../jobs.js';
import { Button } from './Button.jsx';

// What the customer can be told before the job is saved. `body` is missing until the form is complete.
export function JobPreview({ body, error, onRegister }) {
  const [answer, setAnswer] = useState({ preview: null, problem: '' });
  const [saving, setSaving] = useState(false);
  // The effect compares text, because a new object is made each time the page is drawn.
  const question = body && JSON.stringify(body);

  useEffect(() => {
    setAnswer({ preview: null, problem: '' });
    if (!question) return undefined;
    let outdated = false;
    // Wait until the typing rests, then ask once.
    const timer = setTimeout(() => {
      api.post('/jobs/preview', JSON.parse(question)).then(
        (preview) => outdated || setAnswer({ preview, problem: '' }),
        (problem) => outdated || setAnswer({ preview: null, problem: problem.message }),
      );
    }, 300);
    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [question]);

  async function register() {
    setSaving(true);
    await onRegister();
    setSaving(false);
  }

  return (
    <aside className="border-y border-line bg-paper px-5 py-5 lg:sticky lg:top-7">
      <h2 className="text-muted">Ready time</h2>
      <div aria-live="polite" className="mt-2 mb-5 min-h-16">
        <PreviewText isComplete={Boolean(body)} {...answer} />
      </div>
      {error && (
        <p role="alert" className="mb-3 text-danger">
          {error}
        </p>
      )}
      <div className="grid">
        <Button look="main" busy={saving} onClick={register}>
          Register job
        </Button>
      </div>
    </aside>
  );
}

function PreviewText({ isComplete, preview, problem }) {
  if (problem) return <p className="text-danger">{problem}</p>;
  if (!isComplete)
    return (
      <p className="text-muted">Choose the vehicle and the work to see when it can be ready.</p>
    );
  if (!preview) return <p className="text-muted">Working it out…</p>;

  const { estimateMinutes, readyFrom, readyTo, parts, total } = preview;
  const shortParts = parts.filter((line) => line.available < line.quantity);
  const nobodyCanDoIt = !readyFrom && shortParts.length === 0;
  return (
    <>
      {nobodyCanDoIt && (
        <p className="text-amber">
          Nobody on duty can do this work, so there is no ready time yet. The job waits until a
          mechanic with the skill is on duty.
        </p>
      )}
      {readyFrom && (
        <p className="text-2xl leading-tight font-semibold">{readyRange(readyFrom, readyTo)}</p>
      )}
      <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1">
        <dt className="text-muted">Work</dt>
        <dd className="text-right">{formatMinutes(estimateMinutes)}</dd>
        <dt className="text-muted">Labour and parts</dt>
        <dd className="text-right">{formatMoney(total)}</dd>
      </dl>
      {shortParts.length > 0 && (
        <div className="mt-3 text-amber">
          <p className="font-medium">Parts are short, so the job must wait:</p>
          <ul>
            {shortParts.map(({ part, quantity, available }) => (
              <li key={part._id}>
                {part.name}: needs {quantity}, {available} free
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
