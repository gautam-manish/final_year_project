import { useCallback, useState } from 'react';
import { Button } from '../components/Button.jsx';
import { JobLink } from '../components/JobLink.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SearchBox } from '../components/SearchBox.jsx';
import { StatusMark, STATUS_NAMES, statusWord } from '../components/StatusMark.jsx';
import { Table } from '../components/Table.jsx';
import { formatWhen } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';
import { workOf } from '../jobs.js';

const COLUMNS = [
  { title: 'Number', cell: (job) => <JobLink job={job} /> },
  { title: 'Vehicle', cell: (job) => <NumberPlate number={job.vehicle.registrationNo} /> },
  { title: 'Work', office: true, cell: workOf },
  { title: 'Customer', office: true, cell: (job) => job.customer.name },
  { title: 'Arrived', office: true, cell: (job) => formatWhen(job.arrivedAt) },
  { title: 'Status', cell: (job) => <StatusMark status={job.status} /> },
];

const PAGE_SIZE = 20; // as in the server's listJobs()

export function JobsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const jobs = useLoad(`/jobs?${new URLSearchParams({ search, status, page })}`, 10);

  const searchFor = useCallback((text) => {
    setSearch(text);
    setPage(1);
  }, []);

  return (
    <>
      <PageHeader title="All jobs">
        <Button to="/jobs/new" look="main">
          New job
        </Button>
      </PageHeader>
      <div className="flex flex-wrap gap-x-3">
        <SearchBox label="Job number or number plate" onSearch={searchFor} />
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="mb-4 h-10 rounded border border-edge bg-paper px-2.5"
        >
          <option value="">Every status</option>
          {STATUS_NAMES.map((name) => (
            <option key={name} value={name}>
              {statusWord(name)}
            </option>
          ))}
        </select>
      </div>
      <Loaded from={jobs}>
        {({ items, total }) => (
          <>
            <Table
              label="Jobs"
              columns={COLUMNS}
              rows={items}
              empty={search || status ? 'No job matches.' : 'No jobs yet. Register the first one.'}
            />
            <Pages page={page} total={total} onChange={setPage} />
          </>
        )}
      </Loaded>
    </>
  );
}

function Pages({ page, total, onChange }) {
  const lastPage = Math.ceil(total / PAGE_SIZE);
  if (lastPage <= 1) return null;
  return (
    <div className="mt-4 flex items-center gap-3">
      <Button disabled={page === 1} onClick={() => onChange(page - 1)}>
        Newer
      </Button>
      <span className="text-muted">
        Page {page} of {lastPage}
      </span>
      <Button disabled={page === lastPage} onClick={() => onChange(page + 1)}>
        Older
      </Button>
    </div>
  );
}
