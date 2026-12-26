import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { BillForm } from '../forms/BillForm.jsx';
import { Button } from './Button.jsx';
import { Dialog } from './Dialog.jsx';

const FINISHED = ['DONE', 'CANCELLED'];

// "Make bill" once everything of this visit is finished, "Open bill" when there is one.
// A diagnosis and its repair share one bill, which belongs to the diagnosis.
export function JobBillButton({ job }) {
  const [asking, setAsking] = useState(false);
  const navigate = useNavigate();
  const isFinished =
    FINISHED.includes(job.status) && (!job.repair || FINISHED.includes(job.repair.status));
  // A cancelled job costs nothing, but the diagnosis before a declined repair does.
  const hasWork = job.status === 'DONE' || job.parentJob;

  if (job.bill)
    return (
      <Button look="main" to={`/bills/${job.bill._id}`}>
        Open bill
      </Button>
    );
  if (!isFinished || !hasWork) return null;

  async function makeBill({ discount }) {
    const bill = await api.post('/bills', { job: job.parentJob?._id ?? job._id, discount });
    navigate(`/bills/${bill._id}`);
  }

  return (
    <>
      <Button look="main" onClick={() => setAsking(true)}>
        Make bill
      </Button>
      {asking && (
        <Dialog title="Make bill" onClose={() => setAsking(false)}>
          <BillForm onSave={makeBill} onCancel={() => setAsking(false)} />
        </Dialog>
      )}
    </>
  );
}
