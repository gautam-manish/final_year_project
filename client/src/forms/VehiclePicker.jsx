import { useState } from 'react';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { SearchBox } from '../components/SearchBox.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { vehicleName } from '../jobs.js';
import { CustomerForm } from './CustomerForm.jsx';
import { VehicleForm } from './VehicleForm.jsx';

// Finds the vehicle by its plate or its owner, or adds a new customer and vehicle.
// `onPick` receives { customer, vehicle }.
export function VehiclePicker({ onPick }) {
  const [search, setSearch] = useState('');
  const [addingCustomer, setAddingCustomer] = useState(false);
  // The customer who gets a new vehicle, or null.
  const [owner, setOwner] = useState(null);
  const customers = useLoad(search && `/customers?search=${encodeURIComponent(search)}`);

  async function addCustomer(details) {
    setOwner(await api.post('/customers', details));
    setAddingCustomer(false);
  }

  async function addVehicle(details) {
    const vehicle = await api.post('/vehicles', { ...details, customer: owner._id });
    onPick({ customer: owner, vehicle });
  }

  return (
    <>
      <div className="flex flex-wrap gap-x-3">
        <SearchBox label="Number plate, name or phone" onSearch={setSearch} />
        <Button className="mb-4" onClick={() => setAddingCustomer(true)}>
          New customer
        </Button>
      </div>
      {search && (
        <Loaded from={customers}>
          {({ items }) =>
            items.length === 0 ? (
              <p className="text-muted">Nobody matches “{search}”. Add a new customer.</p>
            ) : (
              <CustomerChoices customers={items} onPick={onPick} onAddVehicle={setOwner} />
            )
          }
        </Loaded>
      )}
      {addingCustomer && (
        <Dialog title="New customer" onClose={() => setAddingCustomer(false)}>
          <CustomerForm
            saveLabel="Next: the vehicle"
            onSave={addCustomer}
            onCancel={() => setAddingCustomer(false)}
          />
        </Dialog>
      )}
      {owner && (
        <Dialog title={`Vehicle of ${owner.name}`} onClose={() => setOwner(null)}>
          <VehicleForm
            saveLabel="Add vehicle"
            onSave={addVehicle}
            onCancel={() => setOwner(null)}
          />
        </Dialog>
      )}
    </>
  );
}

function CustomerChoices({ customers, onPick, onAddVehicle }) {
  return (
    <ul className="border-y border-line bg-paper">
      {customers.slice(0, 6).map((customer) => (
        <li key={customer._id} className="border-b border-line px-4 py-3 last:border-0">
          <p>
            <span className="font-medium">{customer.name}</span>{' '}
            <span className="text-muted">{customer.phone}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            {customer.vehicles.map((vehicle) => (
              <button
                key={vehicle._id}
                type="button"
                className="flex items-center gap-2 rounded hover:underline"
                onClick={() => onPick({ customer, vehicle })}
              >
                <NumberPlate number={vehicle.registrationNo} /> {vehicleName(vehicle)}
              </button>
            ))}
            <button
              type="button"
              className="link text-muted"
              onClick={() => onAddVehicle(customer)}
            >
              Another vehicle
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
