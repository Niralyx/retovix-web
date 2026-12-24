import {
  BarChart3, Bell, Building2, CreditCard, FileText, FolderOpen, Home, Package, Percent, Settings, ShoppingBag, ShoppingCart, SlidersHorizontal, Store, ToggleRight,
  UserRound, Users, Zap, type LucideIcon,
} from 'lucide-react';
import { isActive, type NavGroup, type NavItem } from '@/components/layout/navigation';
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
      {
        id: 'inventory', label: 'Inventory', icon: Package, startsOpen: true,
        children: [
          { id: 'items', label: 'Items', to: ROUTES.items, add: { to: ROUTES.newItem, label: 'New Item' }, planned: 'Your products with prices, barcodes, units and tax.' },
          { id: 'categories', label: 'Categories', to: '/inventory/categories', planned: 'Groups that keep products easy to find.' },
          { id: 'adjustments', label: 'Adjustments', to: ROUTES.adjustments, planned: 'Correct the stock after a count, damage or loss.' },
        ],
      },
      {
        id: 'sales', label: 'Sales', icon: ShoppingCart,
        children: [
          { id: 'invoices', label: 'Invoices', to: '/sales/invoices', planned: 'Every bill of the shop, to view, print and send.' },
          { id: 'returns', label: 'Returns', to: '/sales/returns', planned: 'Take products back and refund the customer.' },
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
          { id: 'customer-list', label: 'Customers', to: '/customers', planned: 'Your customers, their purchases and credit.' },
          { id: 'price-lists', label: 'Price lists', to: '/price-lists', planned: 'Special prices for groups of customers.' },
        ],
      },
      { id: 'documents', label: 'Documents', to: '/documents', icon: FolderOpen, planned: 'Bills, licences and other files of the shop.' },
    ],
  },
  {
    id: 'channels', label: 'Sales Channels', icon: Store,
    items: [
      { id: 'registers', label: 'POS registers', to: ROUTES.registers, planned: 'The billing counters of each store, with opening and closing cash.' },
      { id: 'sessions', label: 'Sessions', to: '/channels/sessions', planned: 'Shifts of your cashiers with the cash difference.' },
      { id: 'mobile-store', label: 'Mobile store', to: ROUTES.mobileStore, planned: 'Your shop as an app, where customers order from their phone.' },
      { id: 'online-store', label: 'Online store', to: '/channels/online-store', planned: 'Take orders on your own shop website.' },
    ],
  },
  {
    id: 'reports', label: 'Reports', icon: BarChart3,
    items: [
      { id: 'sales-reports', label: 'Sales reports', to: '/reports/sales', planned: 'Sales by day, product, cashier and store.' },
      { id: 'stock-reports', label: 'Stock reports', to: '/reports/stock', planned: 'Stock value, low stock and slow products.' },
      { id: 'tax-reports', label: 'Tax reports', to: '/reports/tax', planned: 'GST totals for your returns.' },
    ],
  },
];

/** Opens from the gear at the bottom of the rail. */
export const SETTINGS_AREA: NavArea = {
  id: 'settings', label: 'Settings', icon: Settings,
  items: [
    { id: 'all-settings', label: 'All Settings', to: ROUTES.settings, icon: Settings, exact: true },
    {
      id: 'settings-business', label: 'Business', icon: Building2, section: 'Business settings', startsOpen: true,
      children: [
        { id: 'business-profile', label: 'Profile', to: ROUTES.businessProfile },
        { id: 'locations', label: 'Locations', to: '/settings/business/locations', planned: 'Your branches and warehouses with their address and hours.' },
        { id: 'data-backup', label: 'Data Backup', to: '/settings/business/data-backup', planned: 'Download a copy of the data of your business.' },
        { id: 'subscription', label: 'Subscription', to: ROUTES.subscription },
      ],
    },
    {
      id: 'settings-users', label: 'Users & Roles', icon: Users,
      children: [
        { id: 'users', label: 'Users', to: ROUTES.users, add: { to: ROUTES.inviteUsers, label: 'Invite users' }, planned: 'Who may sign in to this business, and to which branches.' },
        { id: 'roles', label: 'Roles', to: '/settings/roles', planned: 'What managers, cashiers and other staff may see and change.' },
      ],
    },
    {
      id: 'settings-taxes', label: 'Taxes & Compliance', icon: Percent,
      children: [
        { id: 'taxes', label: 'Taxes', to: ROUTES.taxes, ownHeader: true },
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
        { id: 'store-preferences', label: 'Store preferences', to: ROUTES.storePreferences, ownHeader: true },
        { id: 'billing-preferences', label: 'Billing preferences', to: '/settings/billing-preferences', planned: 'Discounts, rounding and what cashiers may do.' },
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

const ALL_AREAS = [...NAV_AREAS, SETTINGS_AREA];

const pagesOf = (items: NavItem[]): NavItem[] => items.flatMap((item) => (item.children ? pagesOf(item.children) : [item]));

export const APP_NAV: NavGroup[] = ALL_AREAS.map(({ id, label, items }) => ({ id, label, items }));
export const ALL_PAGES = pagesOf(ALL_AREAS.flatMap((area) => area.items));
export const PLANNED_PAGES: NavItem[] = [
  ...ALL_PAGES.filter((page) => page.planned),
  // Not in the menu: opened from Getting Started.
  { id: 'import-items', label: 'Import Items', to: ROUTES.importItems, planned: 'Add many items at once from a .csv, .tsv or .xls file.' },
];
/** The area a path belongs to; the first one if none. */
export const areaOf = (path: string) => ALL_AREAS.find(({ items }) => items.some((item) => isActive(item, path))) ?? (NAV_AREAS[0] as NavArea);
/** The first page of an area, which its icon opens. */
export const firstPage = (area: NavArea) => pagesOf(area.items)[0]?.to ?? ROUTES.home;
