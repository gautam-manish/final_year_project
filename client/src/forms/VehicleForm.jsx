import { z } from 'zod';
import { Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { VEHICLE_TYPES } from '../format.js';
import { useForm } from '../hooks/useForm.js';
import { requiredText } from './fields.js';

const vehicleSchema = z.object({
  type: z.enum(Object.keys(VEHICLE_TYPES)),
  registrationNo: requiredText('Write the number on the plate', 20).transform((number) =>
    number.toUpperCase().replace(/\s+/g, ' '),
  ),
  make: requiredText('Write the make, like Honda', 50),
  model: requiredText('Write the model, like Shine', 50),
});

export function VehicleForm({ vehicle, saveLabel, onSave, onCancel }) {
  const firstValues = {
    type: vehicle?.type ?? 'BIKE',
    registrationNo: vehicle?.registrationNo ?? '',
    make: vehicle?.make ?? '',
    model: vehicle?.model ?? '',
  };
  const form = useForm(vehicleSchema, firstValues, onSave);

  return (
    <form onSubmit={form.submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Registration number"
          className="sm:col-span-2"
          autoComplete="off"
          {...form.bind('registrationNo')}
        />
        <Field label="Vehicle" as="select" className="sm:col-span-2" {...form.bind('type')}>
          {Object.entries(VEHICLE_TYPES).map(([type, word]) => (
            <option key={type} value={type}>
              {word}
            </option>
          ))}
        </Field>
        <Field label="Make" autoComplete="off" {...form.bind('make')} />
        <Field label="Model" autoComplete="off" {...form.bind('model')} />
      </div>
      <FormActions form={form} saveLabel={saveLabel} onCancel={onCancel} />
    </form>
  );
}
