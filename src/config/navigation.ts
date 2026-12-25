import {
  BarChart3, Building2, FileText, History, Home, Megaphone, Milestone, Package, Percent, ScanBarcode, Settings, ShoppingCart, Store, UserRound, Users, type LucideIcon,
} from 'lucide-react';
import { isActive, type NavItem } from '@/components/layout/navigation';
import { ROUTES } from './routes';

/** An icon in the rail, with its own menu beside it. */
export interface NavArea {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const NAV_AREAS: NavArea[] = [
  {
    id: 'business', label: 'Business', icon: Building2,
    items: [
      { id: 'home', label: 'Home', to: ROUTES.home, icon: Home, exact: true, alsoActive: [ROUTES.gettingStarted] },
      { id: 'billing', permission: 'pos.use', label: 'Billing', to: ROUTES.pos, icon: ScanBarcode },
      {
        id: 'inventory', label: 'Inventory', icon: Package, startsOpen: true,
        children: [
          { id: 'items', permission: 'item.view', label: 'Items', to: ROUTES.items, add: { to: ROUTES.newItem, label: 'New Item', permission: 'item.manage' } },
          { id: 'adjustments', permission: 'cost.view', label: 'Adjustments', to: ROUTES.adjustments, add: { to: ROUTES.newAdjustment, label: 'New Adjustment', permission: 'stock.manage' } },
        ],
      },
      {
        id: 'sales', label: 'Sales', icon: ShoppingCart,
        children: [
          { id: 'invoices', permission: 'sale.view', label: 'Invoices', to: ROUTES.invoices },
          { id: 'returns', permission: 'sale.view', label: 'Returns', to: ROUTES.returns },
        ],
      },
      { id: 'customer-list', permission: 'customer.view', label: 'Customers', to: ROUTES.customers, icon: UserRound, add: { to: `${ROUTES.customers}?new=1`, label: 'New Customer', permission: 'customer.add' } },
    ],
  },
  {
    id: 'channels', label: 'Registers', icon: Store,
    items: [
      { id: 'registers', permission: 'pos.use', label: 'POS registers', to: ROUTES.registers },
      { id: 'sessions', permission: 'sale.view', label: 'Sessions', to: ROUTES.sessions },
    ],
  },
  {
    id: 'reports', label: 'Reports', icon: BarChart3,
    items: [
      { id: 'sales-report', permission: 'report.view', label: 'Sales Report', to: ROUTES.salesReport },
      { id: 'item-report', permission: 'report.view', label: 'Best-Selling Items', to: ROUTES.itemReport },
      { id: 'tax-report', permission: 'report.view', label: 'Tax Report', to: ROUTES.taxReport },
    ],
  },
];

/** Opens from the gear at the bottom of the rail. */
export const SETTINGS_AREA: NavArea = {
  id: 'settings', label: 'Settings', icon: Settings,
  items: [
    { id: 'all-settings', permission: 'staff.manage', label: 'All Settings', to: ROUTES.settings, icon: Settings, exact: true },
    {
      id: 'settings-business', label: 'Business', icon: Building2, section: 'Business settings', startsOpen: true,
      children: [
        { id: 'business-profile', permission: 'business.manage', label: 'Profile', to: ROUTES.businessProfile },
        { id: 'subscription', permission: 'business.manage', label: 'Subscription', to: ROUTES.subscription },
      ],
    },
    {
      id: 'settings-users', label: 'Users & Roles', icon: Users,
      children: [
        { id: 'users', permission: 'staff.manage', label: 'Users', to: ROUTES.users, add: { to: ROUTES.inviteUsers, label: 'Invite users' }, ownHeader: true },
        { id: 'roles', permission: 'staff.manage', label: 'Roles', to: ROUTES.roles, ownHeader: true },
      ],
    },
    {
      id: 'settings-taxes', label: 'Taxes', icon: Percent,
      children: [
        { id: 'taxes', permission: 'business.manage', label: 'Taxes', to: ROUTES.taxes, ownHeader: true },
      ],
    },
    {
      id: 'settings-general', label: 'Billing', icon: FileText, section: 'Module settings',
      children: [
        { id: 'billing-preferences', permission: 'business.manage', label: 'Billing preferences', to: ROUTES.billingPreferences, ownHeader: true },
      ],
    },
  ],
};

/** Opens from the rail too. For everyone, whatever their role. */
export const RELEASES_AREA: NavArea = {
  id: 'releases', label: "What's New", icon: Megaphone,
  items: [
    { id: 'version-history', label: 'Version History', to: ROUTES.versions, icon: History },
    { id: 'roadmap', label: 'Upcoming Versions', to: ROUTES.roadmap, icon: Milestone },
  ],
};

const ALL_AREAS = [...NAV_AREAS, SETTINGS_AREA, RELEASES_AREA];

export const pagesOf = (items: NavItem[]): NavItem[] => items.flatMap((item) => (item.children ? pagesOf(item.children) : [item]));

export const APP_NAV = ALL_AREAS;
export const ALL_PAGES = pagesOf(ALL_AREAS.flatMap((area) => area.items));
/** The area a path belongs to; the first one if none. */
export const areaOf = (path: string) => ALL_AREAS.find(({ items }) => items.some((item) => isActive(item, path))) ?? (NAV_AREAS[0] as NavArea);
/** The first page of an area, which its icon opens. */
export const firstPage = (area: NavArea) => pagesOf(area.items)[0]?.to ?? ROUTES.home;
