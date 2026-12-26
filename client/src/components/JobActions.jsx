import { useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api/client.js';
import { Button } from './Button.jsx';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { JobBillButton } from './JobBillButton.jsx';

// A repair that waits for approval is not here: the customer declines it instead.
const CANCELLABLE = ['WAITING_PARTS', 'READY', 'ASSIGNED'];

// The buttons that fit the status. The server checks again whether the step is allowed.
export function JobActions({ job, reload }) {
  // Which question is open: 'cancel', 'decline' or none.
  const [asking, setAsking] = useState(null);
  const [approving, setApproving] = useState(false);

  async function send(action, message) {
    await api.post(`/jobs/${job._id}/${action}`);
    await reload();
    toast.success(message);
    setAsking(null);
  }

  async function approve() {
    setApproving(true);
    try {
      const { status } = await api.post(`/jobs/${job._id}/approve`);
      await reload();
      toast.success(
        status === 'WAITING_PARTS'
          ? 'Approved. The repair waits for parts.'
          : 'Approved. The repair is in the queue.',
      );
    } catch (error) {
      toast.error(error.message);
    }
    setApproving(false);
  }

  return (
    <div className="flex flex-wrap gap-2">
      {CANCELLABLE.includes(job.status) && (
        <Button look="danger" onClick={() => setAsking('cancel')}>
          Cancel job
        </Button>
      )}
      {job.status === 'WAITING_APPROVAL' && (
        <>
          <Button onClick={() => setAsking('decline')}>Customer declines</Button>
          <Button look="main" busy={approving} onClick={approve}>
            Customer approves
          </Button>
        </>
      )}
      <JobBillButton job={job} />
      {asking === 'cancel' && (
        <ConfirmDialog
          title={`Cancel ${job.jobNumber}?`}
          confirmLabel="Cancel job"
          onConfirm={() => send('cancel', 'Job cancelled')}
          onClose={() => setAsking(null)}
        >
          <p>Its reserved parts become free for other jobs. This cannot be taken back.</p>
        </ConfirmDialog>
      )}
      {asking === 'decline' && (
        <ConfirmDialog
          title="The customer does not want the repair?"
          confirmLabel="Repair declined"
          onConfirm={() => send('decline', 'Repair declined')}
          onClose={() => setAsking(null)}
        >
          <p>The repair is cancelled. Only the diagnosis is billed.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
