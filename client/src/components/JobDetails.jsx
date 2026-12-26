import { formatMinutes, formatMoney, formatWhen } from '../format.js';
import { readyRange } from '../jobs.js';
import { Facts } from './Facts.jsx';
import { StatusMark } from './StatusMark.jsx';
import { Table } from './Table.jsx';

const PART_COLUMNS = [
  { title: 'Part', cell: ({ part }) => part.name },
  { title: 'Needed', right: true, cell: (line) => line.quantity },
  { title: 'Reserved', right: true, cell: (line) => line.reservedQty },
  { title: 'Used', right: true, cell: (line) => line.usedQty },
  {
    title: 'Price for one',
    right: true,
    office: true,
    cell: (line) => formatMoney(line.unitPrice),
  },
];
const HISTORY_COLUMNS = [
  { title: 'When', cell: (step) => formatWhen(step.at) },
  { title: 'Status', cell: (step) => <StatusMark status={step.status} /> },
  { title: 'By', cell: (step) => step.by?.name ?? 'Scheduler' },
];
const NOTE_COLUMN = { title: 'Note', office: true, cell: (step) => step.note };

export function JobFacts({ job }) {
  return (
    <Facts
      facts={[
        ['Customer', job.customer.name],
        [
          'Phone',
          <a href={`tel:${job.customer.phone}`} className="link">
            {job.customer.phone}
          </a>,
        ],
        ['Mechanic', job.mechanic?.name ?? 'Nobody yet'],
        ['Arrived', formatWhen(job.arrivedAt)],
        ['Needed by', job.deadline && formatWhen(job.deadline)],
        [
          'Told to the customer',
          job.quotedReadyFrom && readyRange(job.quotedReadyFrom, job.quotedReadyTo),
        ],
        ['Finished', job.finishedAt && formatWhen(job.finishedAt)],
        ['Estimate', formatMinutes(job.estimateMinutes)],
        ['Worked', job.workedMinutes > 0 && formatMinutes(job.workedMinutes)],
        ['Paused', job.pausedMinutes > 0 && formatMinutes(job.pausedMinutes)],
        ['Labour', formatMoney(job.labourPrice)],
      ]}
    />
  );
}

export function JobParts({ parts }) {
  const rows = parts.map((line) => ({ ...line, _id: line.part._id }));
  return (
    <Table label="Parts" columns={PART_COLUMNS} rows={rows} empty="This job needs no parts." />
  );
}

export function JobHistory({ history }) {
  const rows = history.map((step, index) => ({ ...step, _id: index }));
  const columns = history.some((step) => step.note)
    ? [...HISTORY_COLUMNS, NOTE_COLUMN]
    : HISTORY_COLUMNS;
  return <Table label="History" columns={columns} rows={rows} />;
}
