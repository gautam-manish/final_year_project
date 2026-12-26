// What is wrong with one field, below that field. goToFirstError() looks for this mark.
export function ErrorText({ children, ...rest }) {
  return (
    <p data-error className="mt-1 text-sm text-danger" {...rest}>
      {children}
    </p>
  );
}

// Takes the user to the first wrong field below `container`. In a long form it can be out of view,
// and then a press on Save would seem to do nothing.
export function goToFirstError(container) {
  const field = container.querySelector('[data-error]')?.closest('div, fieldset, section');
  const input = field?.querySelector('input, select, textarea');
  input?.focus({ preventScroll: true });
  input?.scrollIntoView({ block: 'center' });
}
