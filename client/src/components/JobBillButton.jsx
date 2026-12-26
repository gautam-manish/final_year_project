import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { Button } from './Button.jsx';

const FINISHED = ['DONE', 'CANCELLED'];

// "Make bill" once everything of this visit is finished, "Open bill" when there is one.
// A diagnosis and its repair share one bill, which belongs to the diagnosis.
export function JobBillButton({ job }) {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const isFinished = FINISHED.includes(job.status) && (!job.repair || FINISHED.includes(job.repair.status));

  if (job.bill) return <Button look="main" to={`/bills/${job.bill._id}`}>Open bill</Button>;
  if (!isFinished || (job.status === 'CANCELLED' && !job.parentJob)) return null;

  async function makeBill() {
    setBusy(true);
    try {
      const bill = await api.post('/bills', { job: job.parentJob?._id ?? job._id });
      navigate(`/bills/${bill._id}`);
    } catch (error) {
      toast.error(error.message);
      setBusy(false);
    }
  }

  return <Button look="main" busy={busy} onClick={makeBill}>Make bill</Button>;
}
