import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Table } from '../components/Table.jsx';
import { CustomerForm } from '../forms/CustomerForm.jsx';
import { VehicleForm } from '../forms/VehicleForm.jsx';
import { VEHICLE_TYPES } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';

export function CustomerPage() {
  const { id } = useParams();
  const customer = useLoad(`/customers/${id}`);
  return (
    <Loaded from={customer}>
      {(data) => <Customer customer={data} reload={customer.reload} />}
    </Loaded>
  );
}

// `open` says which dialog is open: 'customer', 'remove', 'new vehicle' or a vehicle to change.
function Customer({ customer, reload }) {
  const [open, setOpen] = useState(null);
  const navigate = useNavigate();
  const close = () => setOpen(null);

  async function saveCustomer(details) {
    await api.put(`/customers/${customer._id}`, details);
    await reload();
    toast.success('Customer saved');
    close();
  }

  async function saveVehicle(details) {
    const vehicle = { ...details, customer: customer._id };
    if (open === 'new vehicle') await api.post('/vehicles', vehicle);
    else await api.put(`/vehicles/${open._id}`, vehicle);
    await reload();
    toast.success('Vehicle saved');
    close();
  }

  async function removeCustomer() {
    await api.delete(`/customers/${customer._id}`);
    toast.success(`${customer.name} removed`);
    navigate('/customers');
  }

  const columns = [
    { title: 'Number', cell: (vehicle) => <NumberPlate number={vehicle.registrationNo} /> },
    { title: 'Vehicle', cell: (vehicle) => `${vehicle.make} ${vehicle.model}` },
    { title: 'Type', office: true, cell: (vehicle) => VEHICLE_TYPES[vehicle.type] },
    {
      title: 'Change',
      right: true,
      cell: (vehicle) => (
        <button type="button" className="link" onClick={() => setOpen(vehicle)}>
          Edit
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={customer.name}
        back={{ to: '/customers', label: 'Customers' }}
        note={[customer.phone, customer.address].filter(Boolean).join(', ')}
      >
        <Button onClick={() => setOpen('customer')}>Edit customer</Button>
        <Button look="danger" onClick={() => setOpen('remove')}>
          Remove
        </Button>
      </PageHeader>

      <div className="mt-8 mb-3 flex items-end justify-between">
        <h2 className="text-lg font-semibold">Vehicles</h2>
        <Button onClick={() => setOpen('new vehicle')}>Add vehicle</Button>
      </div>
      <Table
        label="Vehicles"
        columns={columns}
        rows={customer.vehicles}
        empty="No vehicle yet. A job needs one."
      />

      {open === 'customer' && (
        <Dialog title="Edit customer" onClose={close}>
          <CustomerForm
            customer={customer}
            saveLabel="Save customer"
            onSave={saveCustomer}
            onCancel={close}
          />
        </Dialog>
      )}
      {open === 'remove' && (
        <ConfirmDialog
          title={`Remove ${customer.name}?`}
          confirmLabel="Remove customer"
          onConfirm={removeCustomer}
          onClose={close}
        >
          <p>They leave the customer list. Old jobs and bills still show the name.</p>
        </ConfirmDialog>
      )}
      {(open === 'new vehicle' || open?._id) && (
        <Dialog title={open._id ? 'Edit vehicle' : 'Add vehicle'} onClose={close}>
          <VehicleForm
            vehicle={open._id ? open : null}
            saveLabel="Save vehicle"
            onSave={saveVehicle}
            onCancel={close}
          />
        </Dialog>
      )}
    </>
  );
}
