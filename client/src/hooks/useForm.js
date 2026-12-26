import { useState } from 'react';
import { flushSync } from 'react-dom';
import { goToFirstError } from '../components/ErrorText.jsx';

// Holds the values of one form, checks them with a Zod schema and shows the server's errors.
// `save` receives the checked values. Give a field its props with {...form.bind('name')}.
export function useForm(schema, firstValues, save) {
  const [values, setValues] = useState(firstValues);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  function set(name, value) {
    setValues((old) => ({ ...old, [name]: value }));
    setErrors((old) => withoutErrorsOf(name, old));
  }

  function bind(name) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: (event) => set(name, event.target.value),
    };
  }

  // flushSync puts the errors on the page at once, so that the first one can be found there.
  function showErrors(newErrors, formElement) {
    flushSync(() => setErrors(newErrors));
    goToFirstError(formElement);
  }

  async function submit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setMessage('');
    const checked = schema.safeParse(values);
    if (!checked.success) {
      showErrors(errorsByField(checked.error), formElement);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await save(checked.data);
    } catch (error) {
      const fields = error.fields ?? {};
      showErrors(fields, formElement);
      // The same words beside the field and under the form would only be noise.
      if (!Object.values(fields).includes(error.message)) setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return { values, errors, message, saving, set, bind, submit };
}

// A changed list also loses the errors of its lines: "parts" clears "parts.0.quantity" as well.
function withoutErrorsOf(name, errors) {
  const others = Object.entries(errors).filter(
    ([field]) => field !== name && !field.startsWith(`${name}.`),
  );
  return Object.fromEntries(others);
}

// Zod gives a list of problems. A form needs the first one for each field: { 'parts.0.quantity': '...' }.
function errorsByField(zodError) {
  const errors = {};
  for (const issue of zodError.issues) {
    errors[issue.path.join('.')] ??= issue.message;
  }
  return errors;
}
