import { useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Switch } from '../components/Switch.jsx';
import { Table } from '../components/Table.jsx';
import { MechanicForm } from '../forms/MechanicForm.jsx';
import { skillWords } from '../forms/SkillsField.jsx';
import { useLoad } from '../hooks/useLoad.js';

export function MechanicsPage() {
  const mechanics = useLoad('/mechanics?includeInactive=true');
  // null, 'new' or the mechanic who is being changed.
  const [editing, setEditing] = useState(null);
  const close = () => setEditing(null);

  async function saveMechanic(details) {
    if (editing === 'new') await api.post('/mechanics', details);
    else await api.put(`/mechanics/${editing._id}`, details);
    await mechanics.reload();
    toast.success(`${details.name} saved`);
    close();
  }

  async function changeDuty(mechanic) {
    try {
      await api.put(`/mechanics/${mechanic._id}`, { onDuty: !mechanic.onDuty });
      await mechanics.reload();
    } catch (error) {
      toast.error(error.message);
    }
  }

  const columns = [
    {
      title: 'Name',
      cell: (mechanic) => (
        <button type="button" className="record-link" onClick={() => setEditing(mechanic)}>
          {mechanic.name}
        </button>
      ),
    },
    { title: 'Skills', cell: (mechanic) => skillWords(mechanic.skills) },
    { title: 'Email', office: true, cell: (mechanic) => mechanic.email },
    {
      title: 'On duty',
      cell: (mechanic) =>
        mechanic.active ? (
          <Switch
            label={`${mechanic.name} is on duty`}
            on={mechanic.onDuty}
            onChange={() => changeDuty(mechanic)}
          />
        ) : (
          <span className="text-muted">Left the garage</span>
        ),
    },
  ];

  return (
    <>
      <PageHeader title="Mechanics" note="Only mechanics on duty are given work.">
        <Button look="main" onClick={() => setEditing('new')}>
          Add mechanic
        </Button>
      </PageHeader>
      <Loaded from={mechanics}>
        {({ items }) => (
          <Table
            label="Mechanics"
            columns={columns}
            rows={items}
            empty="No mechanics yet. Without one, no job can be given out."
          />
        )}
      </Loaded>
      {editing && (
        <Dialog title={editing === 'new' ? 'Add mechanic' : 'Edit mechanic'} onClose={close}>
          <MechanicForm
            mechanic={editing === 'new' ? null : editing}
            saveLabel="Save mechanic"
            onSave={saveMechanic}
            onCancel={close}
          />
        </Dialog>
      )}
    </>
  );
}
