import { Outlet } from 'react-router';
import { useAuth } from './auth.jsx';
import { SignOutButton } from './SignOutButton.jsx';

// One column and no menu: a mechanic only ever needs the work in front of them.
export function MechanicLayout() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-xl px-4 pb-10">
      <header className="flex h-14 items-center justify-between border-b border-line">
        <span className="font-condensed text-xl font-semibold text-brand">GarageFlow</span>
        <span className="flex items-center gap-4">
          {user.name}
          <SignOutButton />
        </span>
      </header>
      <main className="pt-6">
        <Outlet />
      </main>
    </div>
  );
}
