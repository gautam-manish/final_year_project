import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SearchBox } from '../components/SearchBox.jsx';
import { Table } from '../components/Table.jsx';
import { CustomerForm } from '../forms/CustomerForm.jsx';
import { useLoad } from '../hooks/useLoad.js';

const COLUMNS = [
  {
    title: 'Name',
    cell: (customer) => (
      <Link to={`/customers/${customer._id}`} className="record-link">
        {customer.name}
      </Link>
    ),
  },
  { title: 'Phone', cell: (customer) => customer.phone },
  { title: 'Address', office: true, cell: (customer) => customer.address },
  { title: 'Vehicles', cell: (customer) => <PlateList vehicles={customer.vehicles} /> },
];

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const customers = useLoad(`/customers?search=${encodeURIComponent(search)}`);
  const navigate = useNavigate();

  async function addCustomer(details) {
    const customer = await api.post('/customers', details);
    toast.success(`${customer.name} added`);
    navigate(`/customers/${customer._id}`);
  }

  return (
    <>
      <PageHeader title="Customers">
        <Button look="main" onClick={() => setAdding(true)}>
          Add customer
        </Button>
      </PageHeader>
      <SearchBox label="Name, phone or number plate" onSearch={setSearch} />
      <Loaded from={customers}>
        {({ items }) => (
          <Table
            label="Customers"
            columns={COLUMNS}
            rows={items}
            empty={
              search
                ? `Nobody matches “${search}”.`
                : 'No customers yet. Add the first one when a vehicle comes in.'
            }
          />
        )}
      </Loaded>
      {adding && (
        <Dialog title="Add customer" onClose={() => setAdding(false)}>
          <CustomerForm
            saveLabel="Add customer"
            onSave={addCustomer}
            onCancel={() => setAdding(false)}
          />
        </Dialog>
      )}
    </>
  );
}

function PlateList({ vehicles }) {
  if (vehicles.length === 0) return <span className="text-muted">None yet</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {vehicles.map((vehicle) => (
        <NumberPlate key={vehicle._id} number={vehicle.registrationNo} />
      ))}
    </span>
  );
}
