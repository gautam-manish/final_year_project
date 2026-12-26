import toast from 'react-hot-toast';
import { useAuth } from './auth.jsx';

export function SignOutButton() {
  const { signOut } = useAuth();
  return (
    <button
      type="button"
      className="rounded py-1 text-muted underline underline-offset-2 hover:text-ink"
      onClick={() => signOut().catch((error) => toast.error(error.message))}
    >
      Sign out
    </button>
  );
}
