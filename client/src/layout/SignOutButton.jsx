import toast from 'react-hot-toast';
import { useAuth } from './auth.jsx';

export function SignOutButton() {
  const { signOut } = useAuth();
  return (
    <button
      type="button"
      className="link py-1 text-muted"
      onClick={() => signOut().catch((error) => toast.error(error.message))}
    >
      Sign out
    </button>
  );
}
