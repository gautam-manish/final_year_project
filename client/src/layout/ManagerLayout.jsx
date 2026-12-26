import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from './auth.jsx';
import { SignOutButton } from './SignOutButton.jsx';

const GROUPS = [
  {
    name: 'Workshop',
    pages: [
      ['/', 'Queue'],
      ['/jobs/new', 'New job'],
      ['/jobs', 'All jobs'],
      ['/bills', 'Bills'],
    ],
  },
  {
    name: 'Records',
    pages: [
      ['/customers', 'Customers'],
      ['/parts', 'Parts'],
      ['/catalogue', 'Catalogue'],
      ['/mechanics', 'Mechanics'],
    ],
  },
  {
    name: 'Results',
    pages: [
      ['/dashboard', 'Dashboard'],
      ['/comparison', 'Algorithm comparison'],
    ],
  },
];

export function ManagerLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  // On a phone the menu closes once a page is chosen.
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="min-h-dvh lg:flex print:block">
      <a
        href="#page"
        className="absolute -top-20 left-2 z-20 rounded bg-brand px-3 py-2 text-paper focus:top-2"
      >
        Skip the menu
      </a>
      <aside className="shrink-0 border-line bg-paper max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-56 lg:flex-col lg:overflow-y-auto lg:border-r print:hidden">
        <div className="flex h-14 items-center justify-between px-5 lg:h-16">
          <span className="font-condensed text-xl font-semibold text-brand">GarageFlow</span>
          <button
            type="button"
            className="rounded border border-edge px-3 py-1 font-medium lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        <div
          id="menu"
          className={`${menuOpen ? 'block' : 'hidden'} px-2 pb-4 lg:flex lg:flex-1 lg:flex-col`}
        >
          <nav aria-label="Pages">
            {GROUPS.map((group) => (
              <div key={group.name} className="mb-4">
                <p className="px-3 pb-1 text-sm text-muted">{group.name}</p>
                {group.pages.map(([to, label]) => (
                  <MenuLink key={to} to={to} label={label} />
                ))}
              </div>
            ))}
          </nav>
          <div className="border-t border-line pt-3 lg:mt-auto">
            <MenuLink to="/settings" label="Settings" />
            <p className="mt-3 px-3">{user.name}</p>
            <div className="px-3">
              <SignOutButton />
            </div>
          </div>
        </div>
      </aside>
      <main
        id="page"
        tabIndex={-1}
        className="min-w-0 outline-none flex-1 px-4 py-6 lg:px-8 lg:py-7 print:p-0"
      >
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function MenuLink({ to, label }) {
  // "/" and "/jobs" begin other addresses too, so they match only exactly.
  const exact = to === '/' || to === '/jobs';
  return (
    <NavLink
      to={to}
      end={exact}
      className={({ isActive }) =>
        `block rounded px-3 py-1.5 ${isActive ? 'bg-brand-soft font-medium text-brand' : 'hover:bg-ground'}`
      }
    >
      {label}
    </NavLink>
  );
}
