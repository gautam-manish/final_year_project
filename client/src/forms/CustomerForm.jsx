import { z } from 'zod';
import { Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { useForm } from '../hooks/useForm.js';
import { requiredText } from './fields.js';

const customerSchema = z.object({
  name: requiredText('Write the customer’s name'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d -]{7,15}$/, 'Write a phone number, like 9841234567'),
  address: z.string().trim().max(200, 'Use at most 200 letters'),
});

export function CustomerForm({ customer, saveLabel, onSave, onCancel }) {
  const firstValues = {
    name: customer?.name ?? '',
    phone: customer?.phone ?? '',
    address: customer?.address ?? '',
  };
  const form = useForm(customerSchema, firstValues, onSave);

  return (
    <form onSubmit={form.submit} noValidate>
      <div className="space-y-4">
        <Field label="Name" autoComplete="off" {...form.bind('name')} />
        <Field label="Phone" type="tel" autoComplete="off" {...form.bind('phone')} />
        <Field label="Address" hint="Can stay empty" autoComplete="off" {...form.bind('address')} />
      </div>
      <FormActions form={form} saveLabel={saveLabel} onCancel={onCancel} />
    </form>
  );
}
