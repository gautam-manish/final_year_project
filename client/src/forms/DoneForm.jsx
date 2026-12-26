import { z } from 'zod';
import { FormActions } from '../components/FormActions.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { useForm } from '../hooks/useForm.js';
import { useLoad } from '../hooks/useLoad.js';
import { usedPartLines } from './fields.js';
import { PartLines } from './PartLines.jsx';

const doneSchema = z.object({ parts: usedPartLines });

// The mechanic confirms the parts really used. The rest goes back on the shelf.
export function DoneForm({ job, onSave, onCancel }) {
  const parts = useLoad('/parts');
  const firstLines = job.parts.map(({ part, quantity }) => ({ part: part._id, quantity }));
  const form = useForm(doneSchema, { parts: firstLines }, sendUsedParts);

  function sendUsedParts({ parts: lines }) {
    const used = lines.map(({ part, quantity }) => ({ part, usedQty: quantity }));
    // The server counts a planned part that is not mentioned as used. So a part the mechanic
    // took off the list must be sent with a zero, or the customer would pay for it.
    const notUsed = job.parts
      .filter((planned) => !lines.some((line) => line.part === planned.part._id))
      .map((planned) => ({ part: planned.part._id, usedQty: 0 }));
    return onSave({ parts: [...used, ...notUsed] });
  }

  return (
    <form onSubmit={form.submit} noValidate>
      <p className="mb-4 text-muted">Change this list if you used more, less or something else.</p>
      <Loaded from={parts}>
        {({ items }) => (
          <PartLines
            lines={form.values.parts}
            parts={items}
            errors={form.errors}
            onChange={(lines) => form.set('parts', lines)}
          />
        )}
      </Loaded>
      <FormActions form={form} saveLabel="Finish job" onCancel={onCancel} large />
    </form>
  );
}
