import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StockLevel } from '../components/StockLevel.jsx';
import { Table } from '../components/Table.jsx';
import { PartForm } from '../forms/PartForm.jsx';
import { formatMoney } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';

const COLUMNS = [
  {
    title: 'Part',
    cell: (part) => (
      <>
        <Link to={`/parts/${part._id}`} className="record-link">
          {part.name}
        </Link>
        <span className="text-muted max-md:block"> per {part.unit}</span>
      </>
    ),
  },
  { title: 'In stock', right: true, office: true, cell: (part) => part.onHand },
  { title: 'Reserved', right: true, office: true, cell: (part) => part.reserved },
  { title: 'Free to use', right: true, cell: (part) => part.available },
  { title: 'Level', cell: (part) => <StockLevel part={part} /> },
  { title: 'Price', right: true, office: true, cell: (part) => formatMoney(part.price) },
];

export function PartsPage() {
  const [adding, setAdding] = useState(false);
  const parts = useLoad('/parts');

  async function addPart(details) {
    const part = await api.post('/parts', details);
    await parts.reload();
    toast.success(`${part.name} added`);
    setAdding(false);
  }

  return (
    <>
      <PageHeader title="Parts">
        <Button look="main" onClick={() => setAdding(true)}>
          Add part
        </Button>
      </PageHeader>
      <Loaded from={parts}>
        {({ items }) => (
          <Table
            label="Parts"
            columns={COLUMNS}
            rows={items}
            empty="No parts yet. Add the ones you keep on the shelf."
          />
        )}
      </Loaded>
      {adding && (
        <Dialog title="Add part" onClose={() => setAdding(false)}>
          <PartForm saveLabel="Add part" onSave={addPart} onCancel={() => setAdding(false)} />
        </Dialog>
      )}
    </>
  );
}
