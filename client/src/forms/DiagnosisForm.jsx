import { z } from 'zod';
import { ChoiceButtons } from '../components/ChoiceButtons.jsx';
import { Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { useForm } from '../hooks/useForm.js';
import { useLoad } from '../hooks/useLoad.js';
import { moneyInPaisa, partLines, requiredText, wholeNumber } from './fields.js';
import { PartLines } from './PartLines.jsx';
import { SkillsField } from './SkillsField.jsx';

const diagnosisNotes = requiredText('Write what you found', 500);
const diagnosisSchema = z.discriminatedUnion('repairNeeded', [
  z.object({ repairNeeded: z.literal(false), diagnosisNotes }),
  z.object({
    repairNeeded: z.literal(true),
    diagnosisNotes,
    estimateMinutes: wholeNumber({ min: 1, max: 2400 }),
    requiredSkills: z.array(z.string()).min(1, 'Choose at least one skill'),
    labourPrice: moneyInPaisa,
    parts: partLines,
  }),
]);

const EMPTY = {
  repairNeeded: true,
  diagnosisNotes: '',
  estimateMinutes: '',
  requiredSkills: ['general'],
  labourPrice: '',
  parts: [],
};

export function DiagnosisForm({ onSave, onCancel }) {
  const form = useForm(diagnosisSchema, EMPTY, onSave);
  const skills = useLoad('/skills');
  const parts = useLoad('/parts');

  return (
    <form onSubmit={form.submit} noValidate>
      <div className="space-y-5">
        <Field as="textarea" label="What is wrong" {...form.bind('diagnosisNotes')} />
        <ChoiceButtons
          label="Does it need a repair?"
          choices={[
            [true, 'Yes'],
            [false, 'No repair needed'],
          ]}
          value={form.values.repairNeeded}
          onChange={(repairNeeded) => form.set('repairNeeded', repairNeeded)}
        />
        {form.values.repairNeeded && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Repair time"
                unit="min"
                inputMode="numeric"
                {...form.bind('estimateMinutes')}
              />
              <Field
                label="Labour price"
                before="Rs"
                inputMode="decimal"
                {...form.bind('labourPrice')}
              />
            </div>
            <SkillsField
              label="Skills needed"
              skills={skills.data?.items ?? []}
              value={form.values.requiredSkills}
              error={form.errors.requiredSkills}
              onChange={(value) => form.set('requiredSkills', value)}
            />
            <PartLines
              lines={form.values.parts}
              parts={parts.data?.items ?? []}
              errors={form.errors}
              onChange={(lines) => form.set('parts', lines)}
            />
          </>
        )}
      </div>
      <FormActions form={form} saveLabel="Finish diagnosis" onCancel={onCancel} large />
    </form>
  );
}
