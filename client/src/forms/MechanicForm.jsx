import { z } from 'zod';
import { CheckBox, Field } from '../components/Field.jsx';
import { FormActions } from '../components/FormActions.jsx';
import { useForm } from '../hooks/useForm.js';
import { requiredText } from './fields.js';

const PASSWORD_RULE = 'Use at least 8 letters or digits';
const newPassword = z.string().min(8, PASSWORD_RULE).max(72, 'Use at most 72 letters or digits');

// "General, engine" becomes ['general', 'engine'].
function splitWords(text) {
  return text
    .toLowerCase()
    .split(',')
    .map((word) => word.trim())
    .filter(Boolean);
}

const newMechanicSchema = z.object({
  name: requiredText('Write the mechanic’s name'),
  email: z.email('Write an email address, like name@garage.test'),
  password: newPassword,
  skills: requiredText('Write at least one skill').transform(splitWords),
  active: z.boolean(),
});
// An empty password field leaves the old password as it is.
const oldMechanicSchema = newMechanicSchema.extend({
  password: z.union([z.literal('').transform(() => undefined), newPassword]),
});

export function MechanicForm({ mechanic, saveLabel, onSave, onCancel }) {
  const firstValues = {
    name: mechanic?.name ?? '',
    email: mechanic?.email ?? '',
    password: '',
    skills: mechanic?.skills.join(', ') ?? 'general',
    active: mechanic?.active ?? true,
  };
  const form = useForm(mechanic ? oldMechanicSchema : newMechanicSchema, firstValues, onSave);

  return (
    <form onSubmit={form.submit} noValidate>
      <div className="space-y-4">
        <Field label="Name" autoComplete="off" {...form.bind('name')} />
        <Field
          label="Email"
          type="email"
          hint="Used to sign in"
          autoComplete="off"
          {...form.bind('email')}
        />
        <Field
          label={mechanic ? 'New password' : 'Password'}
          type="password"
          hint={mechanic ? 'Leave this empty to keep the old one' : PASSWORD_RULE}
          autoComplete="new-password"
          {...form.bind('password')}
        />
        <Field
          label="Skills"
          hint="With commas between them, like general, engine. The catalogue offers the same words."
          autoComplete="off"
          {...form.bind('skills')}
        />
        {mechanic && (
          <CheckBox
            label="Works here"
            hint="Untick this when the mechanic leaves. Old jobs keep the name."
            checked={form.values.active}
            onChange={(event) => form.set('active', event.target.checked)}
          />
        )}
      </div>
      <FormActions form={form} saveLabel={saveLabel} onCancel={onCancel} />
    </form>
  );
}
