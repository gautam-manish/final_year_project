import { z } from 'zod';
import { Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { useForm } from '../hooks/useForm.js';
import { moneyInPaisa, paisaToInput, requiredText, wholeNumber } from './fields.js';

const partSchema = z.object({
  name: requiredText('Write the name of the part'),
  unit: requiredText('Write how it is counted, like piece or litre', 20),
  price: moneyInPaisa,
  reorderLevel: wholeNumber(),
});

export function PartForm({ part, saveLabel, onSave, onCancel }) {
  const firstValues = {
    name: part?.name ?? '',
    unit: part?.unit ?? 'piece',
    price: paisaToInput(part?.price),
    reorderLevel: part?.reorderLevel ?? '',
  };
  const form = useForm(partSchema, firstValues, onSave);

  return (
    <form onSubmit={form.submit} noValidate>
      <div className="space-y-4">
        <Field label="Name" autoComplete="off" {...form.bind('name')} />
        <Field
          label="Counted in"
          hint="For example piece, litre or set"
          autoComplete="off"
          {...form.bind('unit')}
        />
        <Field label="Price for one" before="Rs" inputMode="decimal" {...form.bind('price')} />
        <Field
          label="Warn when only this many are left"
          unit={form.values.unit}
          inputMode="numeric"
          {...form.bind('reorderLevel')}
        />
      </div>
      <FormActions form={form} saveLabel={saveLabel} onCancel={onCancel} />
    </form>
  );
}
