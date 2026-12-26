import { useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Table } from '../components/Table.jsx';
import { ServiceForm } from '../forms/ServiceForm.jsx';
import { skillWords } from '../forms/SkillsField.jsx';
import { formatMinutes, formatMoney, VEHICLE_TYPES } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';

function partWords(lines) {
  return lines.map((line) => `${line.quantity} × ${line.part.name}`).join(', ');
}

export function CataloguePage() {
  const services = useLoad('/services?includeInactive=true');
  const parts = useLoad('/parts');
  const skills = useLoad('/skills');
  // null, 'new' or the service that is being changed.
  const [editing, setEditing] = useState(null);
  const close = () => setEditing(null);

  async function saveService(details) {
    if (editing === 'new') await api.post('/services', details);
    else await api.put(`/services/${editing._id}`, details);
    await services.reload();
    toast.success(`${details.name} saved`);
    close();
  }

  const columns = [
    {
      title: 'Service',
      cell: (service) => (
        <>
          <button type="button" className="record-link" onClick={() => setEditing(service)}>
            {service.name}
          </button>
          {!service.active && <span className="text-muted"> (not offered)</span>}
        </>
      ),
    },
    { title: 'Vehicle', cell: (service) => VEHICLE_TYPES[service.vehicleType] },
    { title: 'Time', right: true, cell: (service) => formatMinutes(service.estimateMinutes) },
    { title: 'Skills', office: true, cell: (service) => skillWords(service.requiredSkills) },
    { title: 'Parts', office: true, cell: (service) => partWords(service.parts) },
    {
      title: 'Labour',
      right: true,
      office: true,
      cell: (service) => formatMoney(service.labourPrice),
    },
  ];

  return (
    <>
      <PageHeader
        title="Catalogue"
        note="The services the garage offers. Times get better by themselves as jobs are finished."
      >
        <Button look="main" onClick={() => setEditing('new')}>
          Add service
        </Button>
      </PageHeader>
      <Loaded from={services}>
        {({ items }) => (
          <Table
            label="Services"
            columns={columns}
            rows={items}
            empty="No services yet. Add the first one."
          />
        )}
      </Loaded>
      {editing && (
        <Dialog title={editing === 'new' ? 'Add service' : 'Edit service'} onClose={close} wide>
          <Loaded from={parts}>
            {({ items }) => (
              <ServiceForm
                service={editing === 'new' ? null : editing}
                parts={items}
                skills={skills.data?.items ?? []}
                saveLabel="Save service"
                onSave={saveService}
                onCancel={close}
              />
            )}
          </Loaded>
        </Dialog>
      )}
    </>
  );
}
