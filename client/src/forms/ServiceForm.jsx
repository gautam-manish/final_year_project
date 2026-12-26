import { z } from 'zod';
import { CheckBox, Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { VEHICLE_TYPES } from '../format.js';
import { useForm } from '../hooks/useForm.js';
import { moneyInPaisa, paisaToInput, partLines, requiredText, wholeNumber } from './fields.js';
import { PartLines } from './PartLines.jsx';
import { SkillsField } from './SkillsField.jsx';

const serviceSchema = z.object({
  name: requiredText('Write the name of the service'),
  vehicleType: z.enum(Object.keys(VEHICLE_TYPES)),
  estimateMinutes: wholeNumber({ min: 1, max: 2400 }),
  labourPrice: moneyInPaisa,
  requiredSkills: z.array(z.string()).min(1, 'Choose at least one skill'),
  parts: partLines,
  active: z.boolean(),
});

export function ServiceForm({ service, parts, skills, saveLabel, onSave, onCancel }) {
  const form = useForm(serviceSchema, firstValuesOf(service), onSave);

  return (
    <form onSubmit={form.submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" autoComplete="off" {...form.bind('name')} />
        <Field label="Vehicle" as="select" {...form.bind('vehicleType')}>
          {Object.entries(VEHICLE_TYPES).map(([type, word]) => (
            <option key={type} value={type}>
              {word}
            </option>
          ))}
        </Field>
        <Field
          label="Estimated time"
          unit="minutes"
          inputMode="numeric"
          {...form.bind('estimateMinutes')}
        />
        <Field label="Labour price" before="Rs" inputMode="decimal" {...form.bind('labourPrice')} />
      </div>
      <div className="mt-5 space-y-5">
        <SkillsField
          label="Skills needed"
          skills={skills}
          value={form.values.requiredSkills}
          error={form.errors.requiredSkills}
          onChange={(skills) => form.set('requiredSkills', skills)}
        />
        <PartLines
          lines={form.values.parts}
          parts={parts}
          errors={form.errors}
          onChange={(lines) => form.set('parts', lines)}
        />
        <CheckBox
          label="Offered to customers"
          hint="Jobs already registered keep a service that is switched off."
          checked={form.values.active}
          onChange={(event) => form.set('active', event.target.checked)}
        />
      </div>
      <FormActions form={form} saveLabel={saveLabel} onCancel={onCancel} />
    </form>
  );
}

function firstValuesOf(service) {
  return {
    name: service?.name ?? '',
    vehicleType: service?.vehicleType ?? 'BIKE',
    estimateMinutes: service?.estimateMinutes ?? '',
    labourPrice: paisaToInput(service?.labourPrice),
    requiredSkills: service?.requiredSkills ?? ['general'],
    parts: service?.parts.map((line) => ({ part: line.part._id, quantity: line.quantity })) ?? [],
    active: service?.active ?? true,
  };
}
