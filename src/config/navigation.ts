import { BuildingsIcon, ListChecksIcon, SquaresFourIcon } from '@phosphor-icons/react';
import type { NavGroup } from '@/components/layout/navigation';
import { ROUTES } from './routes';

// Sidebar, mobile menu and breadcrumbs read this.
export const APP_NAV: NavGroup[] = [
  {
    id: 'main',
    items: [
      { id: 'home', label: 'Dashboard', to: ROUTES.home, icon: SquaresFourIcon, exact: true },
    ],
  },
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      { id: 'organizations', label: 'My organizations', to: ROUTES.organizations, icon: BuildingsIcon },
      { id: 'onboarding', label: 'Shop setup', to: ROUTES.onboarding, icon: ListChecksIcon },
    ],
  },
];
