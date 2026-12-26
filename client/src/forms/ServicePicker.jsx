import { Loaded } from '../components/Loaded.jsx';
import { formatMinutes, formatMoney } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';

// The catalogue for one type of vehicle, as a list to tick. `chosen` is a list of ids.
export function ServicePicker({ vehicleType, chosen, error, onChange }) {
  const services = useLoad(`/services?vehicleType=${vehicleType}`);

  function toggle(id) {
    onChange(chosen.includes(id) ? chosen.filter((one) => one !== id) : [...chosen, id]);
  }

  return (
    <div className="mt-5">
      <Loaded from={services}>
        {({ items }) => (
          <ul className="border-y border-line bg-paper">
            {items.map((service) => (
              <li key={service._id} className="border-b border-line last:border-0">
                <label
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${chosen.includes(service._id) ? 'bg-brand-soft' : 'hover:bg-ground'}`}
                >
                  <input
                    type="checkbox"
                    className="size-4.5 accent-brand"
                    checked={chosen.includes(service._id)}
                    onChange={() => toggle(service._id)}
                  />
                  <span className="flex-1 font-medium">{service.name}</span>
                  <span className="w-20 text-right">{formatMinutes(service.estimateMinutes)}</span>
                  <span className="w-28 text-right max-sm:hidden">
                    {formatMoney(service.labourPrice + priceOfParts(service))}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
      <p className="mt-1.5 text-sm text-muted max-sm:hidden">
        Prices are for labour and parts together.
      </p>
    </div>
  );
}

function priceOfParts(service) {
  return service.parts.reduce((sum, line) => sum + line.quantity * line.part.price, 0);
}
