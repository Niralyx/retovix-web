import type { RouteObject } from 'react-router-dom';
import { NotFoundPage } from '@/app/pages/StatusPages';
import { ROUTES } from '@/config/routes';

/** Pages inside the sidebar and navbar. Every page is loaded on demand. */
export const appRoutes: RouteObject[] = [
  { path: ROUTES.home, lazy: async () => ({ Component: (await import('@/app/pages/HomePage')).HomePage }) },
  // features
  { path: '*', element: <NotFoundPage /> },
];
