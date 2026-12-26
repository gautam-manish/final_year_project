import { Button } from '../components/Button.jsx';
import { PageHeader } from '../components/PageHeader.jsx';

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="There is no such page" note="The address may be old or mistyped." />
      <Button to="/">Go to the first page</Button>
    </>
  );
}
