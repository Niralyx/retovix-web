import {
  BarChart3, Bell, Building2, CreditCard, FileText, FolderOpen, Home, Package, Percent, ScanBarcode, Settings, ShoppingBag, ShoppingCart, SlidersHorizontal, Store, ToggleRight,
  UserRound, Users, Zap, type LucideIcon,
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

/** Only owners see what is still being built. */
const forOwners = (items: NavItem[]): NavItem[] => items.map((item) => ({ ...item, ...(item.children && { children: forOwners(item.children) }), ...(item.planned && { permission: 'business.manage' }) }));

const SHOP_AREAS: NavArea[] = [
  {
    id: 'business', label: 'Business', icon: Building2,
    items: [
      { id: 'home', label: 'Home', to: ROUTES.home, icon: Home, exact: true, alsoActive: [ROUTES.gettingStarted] },
      { id: 'billing', permission: 'pos.use', label: 'Billing', to: ROUTES.pos, icon: ScanBarcode },
      {
        id: 'inventory', label: 'Inventory', icon: Package, startsOpen: true,
        children: [
          { id: 'items', permission: 'item.view', label: 'Items', to: ROUTES.items, add: { to: ROUTES.newItem, label: 'New Item', permission: 'item.manage' } },
          { id: 'categories', label: 'Categories', to: '/inventory/categories', planned: 'Groups that keep products easy to find.' },
          { id: 'adjustments', permission: 'cost.view', label: 'Adjustments', to: ROUTES.adjustments, add: { to: ROUTES.newAdjustment, label: 'New Adjustment', permission: 'stock.manage' } },
        ],
      },
      {
        id: 'sales', label: 'Sales', icon: ShoppingCart,
        children: [
          { id: 'invoices', permission: 'sale.view', label: 'Invoices', to: ROUTES.invoices },
          { id: 'returns', permission: 'sale.view', label: 'Returns', to: ROUTES.returns },
          { id: 'payments', label: 'Payments', to: '/sales/payments', planned: 'Money received by cash, card and UPI.' },
        ],
      },
      {
        id: 'purchases', label: 'Purchases', icon: ShoppingBag,
        children: [
          { id: 'suppliers', label: 'Suppliers', to: '/purchases/suppliers', planned: 'Who you buy from, and what you owe them.' },
          { id: 'purchase-orders', label: 'Purchase orders', to: '/purchases/orders', planned: 'Order goods and follow what has arrived.' },
          { id: 'goods-receipts', label: 'Goods receipts', to: '/purchases/receipts', planned: 'Receive goods and add them to the stock.' },
        ],
      },
      {
        id: 'customers', label: 'Customers & Perks', icon: UserRound,
        children: [
          { id: 'customer-list', permission: 'customer.view', label: 'Customers', to: ROUTES.customers, add: { to: `${ROUTES.customers}?new=1`, label: 'New Customer', permission: 'customer.add' } },
          { id: 'price-lists', label: 'Price lists', to: '/price-lists', planned: 'Special prices for groups of customers.' },
        ],
      },
      { id: 'documents', label: 'Documents', to: '/documents', icon: FolderOpen, planned: 'Bills, licences and other files of the shop.' },
    ],
  },
  {
    id: 'channels', label: 'Sales Channels', icon: Store,
    items: [
      { id: 'registers', permission: 'pos.use', label: 'POS registers', to: ROUTES.registers },
      { id: 'sessions', permission: 'sale.view', label: 'Sessions', to: ROUTES.sessions },
      { id: 'mobile-store', label: 'Mobile store', to: ROUTES.mobileStore, planned: 'Your shop as an app, where customers order from their phone.' },
      { id: 'online-store', label: 'Online store', to: '/channels/online-store', planned: 'Take orders on your own shop website.' },
    ],
  },
  {
    id: 'reports', label: 'Reports', icon: BarChart3,
    items: [
      { id: 'sales-report', permission: 'report.view', label: 'Sales Report', to: ROUTES.salesReport },
      { id: 'item-report', permission: 'report.view', label: 'Best-Selling Items', to: ROUTES.itemReport },
      { id: 'tax-report', permission: 'report.view', label: 'Tax Report', to: ROUTES.taxReport },
      { id: 'stock-reports', label: 'Stock reports', to: '/reports/stock', planned: 'Stock value, low stock and slow products.' },
    ],
  },
];
export const NAV_AREAS = SHOP_AREAS.map((area) => ({ ...area, items: forOwners(area.items) }));

/** Opens from the gear at the bottom of the rail. */
const SETTINGS: NavArea = {
  id: 'settings', label: 'Settings', icon: Settings,
  items: [
    { id: 'all-settings', permission: 'staff.manage', label: 'All Settings', to: ROUTES.settings, icon: Settings, exact: true },
    {
      id: 'settings-business', label: 'Business', icon: Building2, section: 'Business settings', startsOpen: true,
      children: [
        { id: 'business-profile', permission: 'business.manage', label: 'Profile', to: ROUTES.businessProfile },
        { id: 'locations', label: 'Locations', to: '/settings/business/locations', planned: 'Your branches and warehouses with their address and hours.' },
        { id: 'data-backup', label: 'Data Backup', to: '/settings/business/data-backup', planned: 'Download a copy of the data of your business.' },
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
      id: 'settings-taxes', label: 'Taxes & Compliance', icon: Percent,
      children: [
        { id: 'taxes', permission: 'business.manage', label: 'Taxes', to: ROUTES.taxes, ownHeader: true },
        { id: 'direct-taxes', label: 'Direct Taxes', to: '/settings/direct-taxes', planned: 'TDS and TCS on your bills.' },
      ],
    },
    {
      id: 'settings-setup', label: 'Setup & Configurations', icon: ToggleRight,
      children: [
        { id: 'currencies', label: 'Currencies', to: '/settings/currencies', planned: 'Currencies you accept, with their rates.' },
        { id: 'units', label: 'Units', to: '/settings/units', planned: 'Pieces, kilograms, litres and your own units.' },
      ],
    },
    {
      id: 'settings-customization', label: 'Customization', icon: SlidersHorizontal,
      children: [
        { id: 'receipts', label: 'Receipts & invoices', to: '/settings/receipts', planned: 'How your bills look on paper and in emails.' },
        { id: 'number-series', label: 'Number series', to: '/settings/number-series', planned: 'How invoice and order numbers start and continue.' },
      ],
    },
    {
      id: 'settings-notifications', label: 'Notifications', icon: Bell,
      children: [{ id: 'message-templates', label: 'Email & SMS', to: '/settings/notifications', planned: 'Messages to your customers and staff.' }],
    },
    {
      id: 'settings-automation', label: 'Automation', icon: Zap,
      children: [{ id: 'reminders', label: 'Reminders', to: '/settings/reminders', planned: 'Remind customers of open payments on their own.' }],
    },
    {
      id: 'settings-general', label: 'General', icon: FileText, section: 'Module settings',
      children: [
        { id: 'store-preferences', permission: 'business.manage', label: 'Store preferences', to: ROUTES.storePreferences, ownHeader: true },
        { id: 'billing-preferences', permission: 'business.manage', label: 'Billing preferences', to: ROUTES.billingPreferences, ownHeader: true },
      ],
    },
    {
      id: 'settings-payments', label: 'Payment Integrations', icon: CreditCard,
      children: [{ id: 'payment-providers', label: 'Payment providers', to: '/settings/payments', planned: 'Connect UPI and card payments.' }],
    },
    {
      id: 'settings-inventory', label: 'Inventory', icon: Package,
      children: [{ id: 'stock-preferences', label: 'Stock preferences', to: '/settings/stock', planned: 'Low stock alerts, batches and serial numbers.' }],
    },
  ],
};
export const SETTINGS_AREA: NavArea = { ...SETTINGS, items: forOwners(SETTINGS.items) };

const ALL_AREAS = [...NAV_AREAS, SETTINGS_AREA];

export const pagesOf = (items: NavItem[]): NavItem[] => items.flatMap((item) => (item.children ? pagesOf(item.children) : [item]));

export const APP_NAV = ALL_AREAS;
export const ALL_PAGES = pagesOf(ALL_AREAS.flatMap((area) => area.items));
export const PLANNED_PAGES = ALL_PAGES.filter((page) => page.planned);
/** The area a path belongs to; the first one if none. */
export const areaOf = (path: string) => ALL_AREAS.find(({ items }) => items.some((item) => isActive(item, path))) ?? (NAV_AREAS[0] as NavArea);
/** The first page of an area, which its icon opens. */
export const firstPage = (area: NavArea) => pagesOf(area.items)[0]?.to ?? ROUTES.home;
