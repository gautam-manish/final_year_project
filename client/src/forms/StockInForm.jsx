import { z } from 'zod';
import { Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { useForm } from '../hooks/useForm.js';
import { wholeNumber } from './fields.js';

const stockInSchema = z.object({ quantity: wholeNumber({ min: 1, max: 10000 }) });

export function StockInForm({ part, onSave, onCancel }) {
  const form = useForm(stockInSchema, { quantity: '' }, onSave);

  return (
    <form onSubmit={form.submit} noValidate>
      <p className="mb-4 text-muted">
        In stock now: {part.onHand}. Jobs that wait for this part get it first, the oldest job
        before the others.
      </p>
      <Field
        label="How many came in"
        unit={part.unit}
        inputMode="numeric"
        autoFocus
        {...form.bind('quantity')}
      />
      <FormActions form={form} saveLabel="Add to stock" onCancel={onCancel} />
    </form>
  );
}
