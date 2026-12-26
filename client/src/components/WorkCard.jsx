import { formatMinutes } from '../format.js';
import { vehicleName, workOf } from '../jobs.js';
import { NumberPlate } from './NumberPlate.jsx';

// One job as the mechanic sees it. The big buttons are given as children.
export function WorkCard({ title, job, children }) {
  return (
    <section>
      <h2 className="mb-2 text-muted">{title}</h2>
      <div className="border-y border-line bg-paper px-4 py-5">
        <NumberPlate number={job.vehicle.registrationNo} size="large" />
        <p className="mt-3 text-2xl font-semibold">{workOf(job)}</p>
        <p className="text-muted">
          {vehicleName(job.vehicle)},{' '}
          <span className="font-condensed font-semibold">{job.jobNumber}</span>
        </p>
        {job.reportedProblem && <p className="mt-3">“{job.reportedProblem}”</p>}
        {job.parts.length > 0 && (
          <ul className="mt-4 border-t border-line">
            {job.parts.map(({ part, quantity }) => (
              <li key={part._id} className="flex justify-between border-b border-line py-2">
                {part.name}
                <span>
                  {quantity} {part.unit}
                </span>
              </li>
            ))}
          </ul>
        )}
        <WorkedTime job={job} />
        <div className="mt-5">{children}</div>
      </div>
    </section>
  );
}

function WorkedTime({ job: { status, workedMinutes, estimateMinutes } }) {
  if (status === 'ASSIGNED')
    return <p className="mt-4">Usually takes {formatMinutes(estimateMinutes)}</p>;
  const isLate = workedMinutes > estimateMinutes;
  const share = Math.min(100, (workedMinutes / estimateMinutes) * 100);
  return (
    <div className="mt-4">
      <p className={isLate ? 'text-amber' : ''}>
        {formatMinutes(workedMinutes)} of about {formatMinutes(estimateMinutes)}
      </p>
      <div aria-hidden="true" className="mt-1.5 h-2 bg-line">
        <div
          className={`h-full ${isLate || status === 'PAUSED' ? 'bg-amber' : 'bg-brand'}`}
          style={{ width: `${share}%` }}
        />
      </div>
    </div>
  );
}
