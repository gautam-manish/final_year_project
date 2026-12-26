import { Button } from '../components/Button.jsx';
import { DayBoard } from '../components/DayBoard.jsx';
import { JobLink } from '../components/JobLink.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatusMark } from '../components/StatusMark.jsx';
import { Table } from '../components/Table.jsx';
import { formatMinutes, formatWhen } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';
import { readyRange, workOf } from '../jobs.js';

const PLATE = {
  title: 'Vehicle',
  cell: (job) => <NumberPlate number={job.vehicle.registrationNo} />,
};
const JOB = {
  title: 'Job',
  cell: (job) => (
    <>
      {workOf(job)}{' '}
      <span className="block text-sm text-muted">
        <JobLink job={job} /> {job.customer.name}
      </span>
    </>
  ),
};
const WAITED = { title: 'Waited', right: true, cell: (job) => formatMinutes(job.waitedMinutes) };

const WAITING_COLUMNS = [
  { title: 'Order', office: true, cell: (job) => job.place },
  PLATE,
  JOB,
  WAITED,
  { title: 'Needs', right: true, office: true, cell: (job) => formatMinutes(job.estimateMinutes) },
  { title: 'Score', right: true, office: true, cell: (job) => job.score.toFixed(2) },
  { title: 'Ready', office: true, cell: (job) => <Ready job={job} /> },
];
const BLOCKED_COLUMNS = [
  PLATE,
  JOB,
  { title: 'Why', cell: (job) => <StatusMark status={job.status} /> },
  { ...WAITED, office: true },
];

export function QueuePage() {
  const queue = useLoad('/queue', 10);
  return (
    <>
      <PageHeader title="Queue">
        <Button to="/jobs/new" look="main">
          New job
        </Button>
      </PageHeader>
      <Loaded from={queue}>{(data) => <Queue {...data} />}</Loaded>
    </>
  );
}

function Queue({ waiting, blocked, ...day }) {
  return (
    <>
      <DayBoard {...day} />

      <div className="mt-8 mb-3 flex items-end justify-between">
        <h2 className="text-lg font-semibold">Waiting for a mechanic</h2>
        <Button to="/decisions">Why this order?</Button>
      </div>
      <Table
        label="Waiting for a mechanic"
        columns={WAITING_COLUMNS}
        rows={waiting.map((job, index) => ({ ...job, place: index + 1 }))}
        empty="Nobody is waiting. New jobs appear here as soon as they are registered."
      />
      {waiting.length > 1 && (
        <p className="mt-2 text-sm text-muted">
          Scores are those of this minute. The order is the one expected when a mechanic gets free.
          By then, short jobs have gained more.
        </p>
      )}

      {blocked.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-lg font-semibold">On hold</h2>
          <Table label="On hold" columns={BLOCKED_COLUMNS} rows={blocked} />
        </>
      )}
    </>
  );
}

function Ready({ job: { forecast, deadline } }) {
  if (!forecast) return <span className="text-amber">Nobody on duty can do it</span>;
  return (
    <>
      {readyRange(forecast.readyFrom, forecast.readyTo)}
      <span className="block text-sm text-muted">
        By {forecast.mechanic.name}
        {deadline && `, needed by ${formatWhen(deadline)}`}
      </span>
    </>
  );
}
