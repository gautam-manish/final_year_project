import { z } from 'zod';
import { FormActions } from '../components/FormActions.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { useForm } from '../hooks/useForm.js';
import { useLoad } from '../hooks/useLoad.js';
import { partLines } from './fields.js';
import { PartLines } from './PartLines.jsx';

const doneSchema = z.object({ parts: partLines });

// The mechanic confirms the parts really used. The rest goes back on the shelf.
export function DoneForm({ job, onSave, onCancel }) {
  const parts = useLoad('/parts');
  const firstLines = job.parts.map(({ part, quantity }) => ({ part: part._id, quantity }));
  const form = useForm(doneSchema, { parts: firstLines }, sendUsedParts);

  function sendUsedParts(values) {
    return onSave({
      parts: values.parts.map(({ part, quantity }) => ({ part, usedQty: quantity })),
    });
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
