import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Facts } from '../components/Facts.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StockLevel } from '../components/StockLevel.jsx';
import { Table } from '../components/Table.jsx';
import { PartForm } from '../forms/PartForm.jsx';
import { StockInForm } from '../forms/StockInForm.jsx';
import { formatMoney, formatWhen } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';

const MOVEMENT_WORDS = {
  STOCK_IN: 'Came in',
  RESERVE: 'Reserved for a job',
  RELEASE: 'No longer reserved',
  CONSUME: 'Used on a job',
  ADJUST: 'Corrected',
};
const MOVEMENT_COLUMNS = [
  { title: 'When', cell: (movement) => formatWhen(movement.createdAt) },
  { title: 'What happened', cell: (movement) => MOVEMENT_WORDS[movement.type] },
  { title: 'Quantity', right: true, cell: (movement) => withSign(movement.change) },
  {
    title: 'Job',
    cell: (movement) =>
      movement.job && (
        <Link to={`/jobs/${movement.job._id}`} className="link">
          {movement.job.jobNumber}
        </Link>
      ),
  },
  { title: 'By', office: true, cell: (movement) => movement.user?.name },
];

function withSign(change) {
  return change > 0 ? `+${change}` : `−${Math.abs(change)}`;
}

export function PartPage() {
  const { id } = useParams();
  const part = useLoad(`/parts/${id}`);
  return <Loaded from={part}>{(data) => <Part part={data} reload={part.reload} />}</Loaded>;
}

// `open` says which dialog is open: 'stock in', 'edit', 'remove' or none.
function Part({ part, reload }) {
  const [open, setOpen] = useState(null);
  const movements = useLoad(`/parts/${part._id}/movements`);
  const navigate = useNavigate();
  const close = () => setOpen(null);

  async function addStock({ quantity }) {
    await api.post(`/parts/${part._id}/stock-in`, { quantity });
    await Promise.all([reload(), movements.reload()]);
    toast.success(`${quantity} added to stock`);
    close();
  }

  async function savePart(details) {
    await api.put(`/parts/${part._id}`, details);
    await reload();
    toast.success('Part saved');
    close();
  }

  async function removePart() {
    await api.delete(`/parts/${part._id}`);
    toast.success(`${part.name} removed`);
    navigate('/parts');
  }

  return (
    <>
      <PageHeader title={part.name} back={{ to: '/parts', label: 'Parts' }}>
        <Button look="danger" onClick={() => setOpen('remove')}>
          Remove
        </Button>
        <Button onClick={() => setOpen('edit')}>Edit part</Button>
        <Button look="main" onClick={() => setOpen('stock in')}>
          Add stock
        </Button>
      </PageHeader>
      <Facts
        facts={[
          ['In stock', String(part.onHand)],
          ['Reserved for jobs', String(part.reserved)],
          ['Free to use', String(part.available)],
          ['Level', <StockLevel part={part} />],
          ['Warn at', String(part.reorderLevel)],
          ['Counted in', part.unit],
          ['Price for one', formatMoney(part.price)],
        ]}
      />

      <h2 className="mt-8 mb-3 text-lg font-semibold">Movements</h2>
      <Loaded from={movements}>
        {({ items }) => (
          <Table
            label="Movements"
            columns={MOVEMENT_COLUMNS}
            rows={items}
            empty="Nothing has come in or gone out yet."
          />
        )}
      </Loaded>

      {open === 'stock in' && (
        <Dialog title={`Add stock: ${part.name}`} onClose={close}>
          <StockInForm part={part} onSave={addStock} onCancel={close} />
        </Dialog>
      )}
      {open === 'edit' && (
        <Dialog title="Edit part" onClose={close}>
          <PartForm part={part} saveLabel="Save part" onSave={savePart} onCancel={close} />
        </Dialog>
      )}
      {open === 'remove' && (
        <ConfirmDialog
          title={`Remove ${part.name}?`}
          confirmLabel="Remove part"
          onConfirm={removePart}
          onClose={close}
        >
          <p>It leaves the parts list. Old jobs and bills still show it.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
