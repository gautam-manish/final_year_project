import { z } from 'zod';
import { Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { useForm } from '../hooks/useForm.js';
import { moneyInPaisa } from './fields.js';

const billSchema = z.object({ discount: moneyInPaisa });

export function BillForm({ onSave, onCancel }) {
  const form = useForm(billSchema, { discount: '0' }, onSave);
  return (
    <form onSubmit={form.submit} noValidate>
      <p className="mb-4 text-muted">Labour and the parts really used are added by themselves.</p>
      <Field label="Discount" before="Rs" inputMode="decimal" {...form.bind('discount')} />
      <FormActions form={form} saveLabel="Make bill" onCancel={onCancel} />
    </form>
  );
}
