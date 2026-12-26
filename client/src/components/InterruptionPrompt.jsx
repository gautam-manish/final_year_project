import { formatMinutes, formatTime } from '../format.js';
import { vehicleName, workOf } from '../jobs.js';
import { Button } from './Button.jsx';
import { NumberPlate } from './NumberPlate.jsx';

// Asks the mechanic to pause a long job for a quick one. It takes the place of the whole page,
// because the customer of the quick job is waiting for the answer.
export function InterruptionPrompt({ prompt, busy, onAnswer }) {
  const { quickJob, longJob, budgetLeft, expiresAt, canAskLater } = prompt;
  return (
    <section role="alertdialog" aria-labelledby="prompt-title" aria-describedby="prompt-text">
      <h1 id="prompt-title" className="text-[1.625rem] leading-tight font-semibold">
        Can you pause for a quick job?
      </h1>
      <div className="mt-5 border-y border-line bg-paper px-4 py-5">
        <NumberPlate number={quickJob.vehicle.registrationNo} size="large" />
        <p className="mt-3 text-2xl font-semibold">
          {workOf(quickJob)}, {formatMinutes(quickJob.estimateMinutes)}
        </p>
        <p className="text-muted">{vehicleName(quickJob.vehicle)}</p>
      </div>
      <p id="prompt-text" className="my-5">
        Your job on <NumberPlate number={longJob.vehicle.registrationNo} /> waits meanwhile. It may
        still be paused for {formatMinutes(budgetLeft)}, and you go back to it right after.
      </p>
      <div className="space-y-3">
        <Button look="main" size="large" busy={busy} onClick={() => onAnswer('ACCEPT')}>
          Pause now
        </Button>
        {canAskLater && (
          <Button size="large" disabled={busy} onClick={() => onAnswer('LATER')}>
            Need 5 minutes
          </Button>
        )}
        <Button size="large" disabled={busy} onClick={() => onAnswer('DECLINE')}>
          Not safe to stop
        </Button>
      </div>
      <p className="mt-4 text-sm text-muted">
        Without an answer by {formatTime(expiresAt)}, you simply carry on.
      </p>
    </section>
  );
}
