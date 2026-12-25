import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';

/** Joined buttons that switch between a few pages of one kind, inside a title bar. Phones scroll them sideways. */
export const SwitchTabs = ({ label, pages }: { label: string; pages: { to: string; label: string }[] }) => (
  <nav aria-label={label} className="scrollbar-none flex max-w-full min-w-0 overflow-x-auto rounded-md bg-subtle p-0.5">
    {pages.map((page) => (
      <NavLink
        key={page.to} to={page.to}
        className={({ isActive }) => cn('flex min-h-8 shrink-0 items-center rounded-md px-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus', isActive ? 'bg-surface font-semibold text-primary' : 'text-muted hover:text-foreground')}
      >
        {page.label}
      </NavLink>
    ))}
  </nav>
);
