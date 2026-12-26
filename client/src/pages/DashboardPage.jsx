import { Link } from 'react-router';
import { JobLink } from '../components/JobLink.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StockLevel } from '../components/StockLevel.jsx';
import { Table } from '../components/Table.jsx';
import { formatDay, formatMinutes, formatMoney, formatWhen } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';
import { compareWithQuote, readyRange } from '../jobs.js';

const FINISHED_COLUMNS = [
  { title: 'Job', office: true, cell: ({ job }) => <JobLink job={job} /> },
  { title: 'Vehicle', cell: ({ job }) => <NumberPlate number={job.vehicle.registrationNo} /> },
  {
    title: 'Told to the customer',
    office: true,
    cell: (line) => readyRange(line.quotedReadyFrom, line.quotedReadyTo),
  },
  { title: 'Finished', cell: (line) => formatWhen(line.finishedAt) },
  { title: 'Result', cell: (line) => <Result line={line} /> },
];
const STOCK_COLUMNS = [
  {
    title: 'Part',
    cell: (part) => (
      <Link to={`/parts/${part._id}`} className="record-link">
        {part.name}
      </Link>
    ),
  },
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

function Dashboard({
  data: { doneToday, averageWaitToday, waitingNow, unpaidBills, finished, lowStock },
}) {
  const inTime = finished.filter((line) => compareWithQuote(line) <= 0).length;
  return (
    <>
      <dl className="grid grid-cols-2 border-y border-line bg-paper lg:grid-cols-4">
        <Figure name="Jobs done today" value={doneToday} />
        <Figure
          name="Average wait today"
          value={averageWaitToday === null ? 'None yet' : formatMinutes(averageWaitToday)}
        />
        <Figure name="Waiting now" value={waitingNow} />
        <Figure
          name={
            <Link to="/bills" className="link">
              Not paid yet, {unpaidBills.count === 1 ? '1 bill' : `${unpaidBills.count} bills`}
            </Link>
          }
          value={formatMoney(unpaidBills.total)}
        />
      </dl>

      <h2 className="mt-8 text-lg font-semibold">Were vehicles ready when we said?</h2>
      <p className="mb-3 text-muted">
        {finished.length > 0 &&
          `By the time told to the customer: ${inTime} of the last ${finished.length} jobs.`}
      </p>
      <Table
        label="Told and real ready times"
        columns={FINISHED_COLUMNS}
        rows={finished.map((line) => ({ ...line, _id: line.job._id }))}
        empty="No finished jobs yet."
      />

      <h2 className="mt-8 mb-3 text-lg font-semibold">Parts to buy</h2>
      <Table
        label="Parts to buy"
        columns={STOCK_COLUMNS}
        rows={lowStock}
        empty="Every part is above its warning level."
      />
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

function Result({ line }) {
  const late = compareWithQuote(line);
  if (late > 0) return <span className="text-amber">{formatMinutes(late)} late</span>;
  return late < 0 ? `${formatMinutes(-late)} early` : 'In time';
}
