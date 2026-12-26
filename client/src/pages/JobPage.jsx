import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { JobFacts, JobHistory, JobParts } from '../components/JobDetails.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { StatusMark } from '../components/StatusMark.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { vehicleName, workOf } from '../jobs.js';
import { JobBillButton } from '../components/JobBillButton.jsx';

// A repair that waits for approval is not here: the customer declines it instead.
const CANCELLABLE = ['WAITING_PARTS', 'READY', 'ASSIGNED'];

export function JobPage() {
  const { id } = useParams();
  const job = useLoad(`/jobs/${id}`, 10);
  return <Loaded from={job}>{(data) => <Job job={data} reload={job.reload} />}</Loaded>;
}

function Job({ job, reload }) {
  return (
    <>
      <header className="mb-5">
        <Link to="/jobs" className="link text-muted">← All jobs</Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <NumberPlate number={job.vehicle.registrationNo} size="large" />
            <div>
              <h1 className="text-[1.625rem] leading-tight font-semibold">{workOf(job)}</h1>
              <p className="mt-0.5 flex flex-wrap gap-x-3 text-muted">
                <span className="font-condensed font-semibold text-ink">{job.jobNumber}</span>
                {vehicleName(job.vehicle)}
                <StatusMark status={job.status} />
              </p>
            </div>
          </div>
          <JobActions job={job} reload={reload} />
        </div>
      </header>

      <JobFacts job={job} />
      <Relatives job={job} />
      <Words title="What the customer says" text={job.reportedProblem} />
      <Words title="What the mechanic found" text={job.diagnosisNotes} />

      <h2 className="mt-8 mb-3 text-lg font-semibold">Parts</h2>
      <JobParts parts={job.parts} />
      <h2 className="mt-8 mb-3 text-lg font-semibold">History</h2>
      <JobHistory history={job.history} />
    </>
  );
}

// The buttons that fit the status. The server checks again whether the step is allowed.
function JobActions({ job, reload }) {
  const [asking, setAsking] = useState(null);

  async function send(action, message) {
    await api.post(`/jobs/${job._id}/${action}`);
    await reload();
    toast.success(message);
    setAsking(null);
  }

  async function approve() {
    try {
      await send('approve', 'Approved. The repair is in the queue.');
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {CANCELLABLE.includes(job.status) && <Button look="danger" onClick={() => setAsking('cancel')}>Cancel job</Button>}
      {job.status === 'WAITING_APPROVAL' && (
        <>
          <Button onClick={() => setAsking('decline')}>Customer declines</Button>
          <Button look="main" onClick={approve}>Customer approves</Button>
        </>
      )}
      <JobBillButton job={job} />
      {asking === 'cancel' && (
        <ConfirmDialog title={`Cancel ${job.jobNumber}?`} confirmLabel="Cancel job" onConfirm={() => send('cancel', 'Job cancelled')} onClose={() => setAsking(null)}>
          <p>Its reserved parts become free for other jobs. This cannot be taken back.</p>
        </ConfirmDialog>
      )}
      {asking === 'decline' && (
        <ConfirmDialog title="The customer does not want the repair?" confirmLabel="Repair declined" onConfirm={() => send('decline', 'Repair declined')} onClose={() => setAsking(null)}>
          <p>The repair is cancelled. Only the diagnosis is billed.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

// A diagnosis and the repair that came from it point at each other.
function Relatives({ job: { parentJob, repair } }) {
  if (parentJob) return <p className="mt-4">This repair comes from the diagnosis <Link to={`/jobs/${parentJob._id}`} className="link">{parentJob.jobNumber}</Link>.</p>;
  if (repair) return <p className="mt-4 flex flex-wrap gap-x-2">The repair from this diagnosis is <Link to={`/jobs/${repair._id}`} className="link">{repair.jobNumber}</Link> <StatusMark status={repair.status} /></p>;
  return null;
}

function Words({ title, text }) {
  if (!text) return null;
  return (
    <section className="mt-6 max-w-2xl">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 whitespace-pre-line">{text}</p>
    </section>
  );
}
