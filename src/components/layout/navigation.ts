import type { ComponentType, SVGProps } from 'react';
import type { Permission } from '@/config/permissions';

/** Any icon component: Phosphor (menu default), Lucide, Tabler, your own SVG. */
export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>;

export interface NavItem {
  id: string;
  label: string;
  /** From ROUTES. Leave out for a parent that only opens its children. */
  to?: string;
  icon?: NavIcon;
  children?: NavItem[];
  badge?: string | number;
  permission?: Permission;
  /** Active only on exactly this path. */
  exact?: boolean;
  /** Full URL that opens in a new tab. */
  external?: string;
  /** Other paths that belong to this item. */
  alsoActive?: string[];
  /** What can be added there. "Find or do" offers it. */
  add?: undefined | { to: string; label: string; permission?: Permission };
}

export interface NavGroup {
  id: string;
  label?: string;
  items: NavItem[];
}

export type CanSee = (permission: Permission) => boolean;

/** Removes what the person may not see, and parents and groups left empty. */
export function filterNav<Group extends NavGroup>(groups: Group[], can: CanSee): Group[] {
  const keep = (items: NavItem[]): NavItem[] =>
    items.flatMap((item) => {
      if (item.permission && !can(item.permission)) return [];
      if (item.add?.permission && !can(item.add.permission)) return [{ ...item, add: undefined }];
      if (!item.children) return [item];
      const children = keep(item.children);
      return children.length ? [{ ...item, children }] : [];
    });
  return groups.map((g) => ({ ...g, items: keep(g.items) })).filter((g) => g.items.length > 0);
}

export function isActive(item: NavItem, path: string): boolean {
  if (item.children?.some((child) => isActive(child, path))) return true;
  if (item.alsoActive?.includes(path)) return true;
  if (!item.to) return false;
  return path === item.to || (!item.exact && item.to !== '/' && path.startsWith(`${item.to}/`));
}
