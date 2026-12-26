import { JobLink } from '../components/JobLink.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { formatMinutes, formatWhen } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';
import { workOf } from '../jobs.js';

export function DecisionsPage() {
  const decisions = useLoad('/decisions', 10);
  return (
    <>
      <PageHeader title="Why this order?" back={{ to: '/', label: 'Queue' }} />
      <div className="mb-8 max-w-2xl">
        <p>When a mechanic is free, the waiting job with the highest score goes next:</p>
        <p className="my-3 font-medium">
          score = (minutes waited + minutes needed) ÷ minutes needed
        </p>
        <p>
          Every score grows while a job waits. A short job’s score grows fast, so it seldom waits
          behind a long repair. A long repair’s score grows too, so its turn always comes. A job
          that must start now to meet the customer’s deadline goes before the others.
        </p>
      </div>
      <h2 className="mb-3 text-lg font-semibold">Latest decisions</h2>
      <Loaded from={decisions}>{({ items }) => <DecisionList decisions={items} />}</Loaded>
    </>
  );
}

function DecisionList({ decisions }) {
  if (decisions.length === 0) {
    return (
      <p className="border-y border-line bg-paper px-4 py-10 text-muted">
        No decisions yet. The first one is made when a mechanic is free and a job is ready.
      </p>
    );
  }
  return (
    <ol className="border-b border-line bg-paper">
      {decisions.map((decision) => (
        <Decision key={decision._id} decision={decision} />
      ))}
    </ol>
  );
}

function Decision({ decision: { at, mechanic, chosenJob, reason, candidates } }) {
  return (
    <li className="grid gap-x-8 gap-y-3 border-t border-line px-4 py-5 lg:grid-cols-[19rem_1fr]">
      <div>
        <p className="text-sm text-muted">
          {formatWhen(at)}, {mechanic.name}
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-2">
          <NumberPlate number={chosenJob.vehicle.registrationNo} /> {workOf(chosenJob)}
        </p>
        <p className="mt-1.5">{reason}</p>
      </div>
      {candidates.length > 1 && <Candidates candidates={candidates} chosenJob={chosenJob} />}
    </li>
  );
}

// The jobs that were compared, best first. The chosen one is green and has the darkest bar.
function Candidates({ candidates, chosenJob }) {
  const highest = Math.max(...candidates.map((candidate) => candidate.score));
  return (
    <table className="w-full self-start text-sm">
      <thead>
        <tr className="text-left text-muted">
          <th scope="col" className="pb-1 font-medium">
            Job
          </th>
          <th scope="col" className="pb-1 text-right font-medium">
            Waited
          </th>
          <th scope="col" className="pb-1 text-right font-medium">
            Needs
          </th>
          <th scope="col" className="pb-1 text-right font-medium">
            Score
          </th>
          <th scope="col" className="w-2/5 max-sm:hidden">
            <span className="sr-only">Score as a bar</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {candidates.map(({ job, waited, estimate, score }) => {
          const chosen = job._id === chosenJob._id;
          return (
            <tr key={job._id} className={chosen ? 'font-medium text-brand' : ''}>
              <td className="py-0.5">
                <JobLink job={job} /> {workOf(job)}
              </td>
              <td className="py-0.5 text-right">{formatMinutes(waited)}</td>
              <td className="py-0.5 text-right">{formatMinutes(estimate)}</td>
              <td className="py-0.5 text-right">{score.toFixed(2)}</td>
              <td className="py-0.5 pl-4 max-sm:hidden">
                <span
                  className={`block h-2.5 ${chosen ? 'bg-brand' : 'bg-line'}`}
                  style={{ width: `${(score / highest) * 100}%` }}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
