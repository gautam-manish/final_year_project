import { Link } from 'react-router';
import { JobLink } from '../components/JobLink.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatusMark, STATUS_NAMES } from '../components/StatusMark.jsx';
import { StockLevel } from '../components/StockLevel.jsx';
import { Table } from '../components/Table.jsx';
import { formatDay, formatMinutes, formatWhen } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';
import { readyRange } from '../jobs.js';

const QUOTE_COLUMNS = [
  { title: 'Job', cell: (job) => <JobLink job={job} /> },
  { title: 'Told to the customer', cell: (job) => readyRange(job.quotedReadyFrom, job.quotedReadyTo) },
  { title: 'Finished', office: true, cell: (job) => formatWhen(job.finishedAt) },
  {
    title: 'Result',
    cell: (job) => (job.lateMinutes > 0 ? <span className="text-amber">{formatMinutes(job.lateMinutes)} late</span> : 'In time'),
  },
];
const STOCK_COLUMNS = [
  { title: 'Part', cell: (part) => <Link to={`/parts/${part._id}`} className="link font-medium">{part.name}</Link> },
  { title: 'Free to use', right: true, cell: (part) => part.available },
  { title: 'Level', cell: (part) => <StockLevel part={part} /> },
];

export function DashboardPage() {
  const dashboard = useLoad('/dashboard', 10);
  return (
    <>
      <PageHeader title="Dashboard" note={formatDay(new Date())} />
      <Loaded from={dashboard}>{(data) => <Dashboard data={data} />}</Loaded>
    </>
  );
}

function Dashboard({ data: { doneToday, averageWaitMinutes, quotes, openJobs, lowStock } }) {
  const openStatuses = STATUS_NAMES.filter((status) => openJobs[status]);
  return (
    <>
      <dl className="grid border-y border-line bg-paper sm:grid-cols-3">
        <Figure name="Jobs done today" value={doneToday} />
        <Figure name="Average wait, last 7 days" value={averageWaitMinutes === null ? 'None yet' : formatMinutes(averageWaitMinutes)} />
        <Figure name="Ready in the told time, last 7 days" value={quotes.total === 0 ? 'None yet' : `${quotes.onTime} of ${quotes.total}`} />
      </dl>

      <h2 className="mt-8 mb-3 text-lg font-semibold">In the garage now</h2>
      <ul className="flex flex-wrap gap-x-10 gap-y-2 border-y border-line bg-paper px-4 py-4">
        {openStatuses.length === 0 && <li className="text-muted">No open jobs.</li>}
        {openStatuses.map((status) => <li key={status} className="flex gap-2"><StatusMark status={status} /> {openJobs[status]}</li>)}
      </ul>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Told and real ready times</h2>
      <Table label="Told and real ready times" columns={QUOTE_COLUMNS} rows={quotes.jobs} empty="No job was finished in the last 7 days." />

      <h2 className="mt-8 mb-3 text-lg font-semibold">Parts to buy</h2>
      <Table label="Parts to buy" columns={STOCK_COLUMNS} rows={lowStock} empty="Every part is above its warning level." />
    </>
  );
}

function Figure({ name, value }) {
  return (
    <div className="px-4 py-4">
      <dt className="text-sm text-muted">{name}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value}</dd>
    </div>
  );
}
