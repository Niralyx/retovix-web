import { BarChart3, Building2, FileText, Landmark, Megaphone, Package, Percent, ScanBarcode, Settings, Store, UserRound, Users, type LucideIcon } from 'lucide-react';
import { isActive, type NavItem } from '@/components/layout/navigation';
import { ROUTES } from './routes';

/** A part of the app, with its pages as tabs below the top bar. */
export interface NavArea {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const TODAY_AREA: NavArea = {
  id: 'today', label: 'Today', icon: Store,
  items: [
    { id: 'home', label: 'Today', to: ROUTES.home, exact: true },
    { id: 'setup', permission: 'business.manage', label: 'Setup', to: ROUTES.gettingStarted },
  ],
};

/** Its first page fills the window and shows these tabs itself. */
export const SELL_AREA: NavArea = {
  id: 'sell', label: 'Sell', icon: ScanBarcode,
  items: [
    { id: 'billing', permission: 'pos.use', label: 'Billing', to: ROUTES.pos },
    { id: 'invoices', permission: 'sale.view', label: 'Invoices', to: ROUTES.invoices },
    { id: 'returns', permission: 'sale.view', label: 'Returns', to: ROUTES.returns },
    { id: 'registers', permission: 'pos.use', label: 'Registers', to: ROUTES.registers },
    { id: 'sessions', permission: 'sale.view', label: 'Sessions', to: ROUTES.sessions },
  ],
};

/** In the top bar, and at the bottom of phones. */
export const NAV_AREAS: NavArea[] = [
  TODAY_AREA,
  SELL_AREA,
  {
    id: 'stock', label: 'Stock', icon: Package,
    items: [
      { id: 'items', permission: 'item.view', label: 'Items', to: ROUTES.items, add: { to: ROUTES.newItem, label: 'New item', permission: 'item.manage' } },
      { id: 'adjustments', permission: 'cost.view', label: 'Adjustments', to: ROUTES.adjustments, add: { to: ROUTES.newAdjustment, label: 'New adjustment', permission: 'stock.manage' } },
      { id: 'labels', permission: 'item.manage', label: 'Labels', to: ROUTES.labels },
      { id: 'item-setup', permission: 'item.manage', label: 'Item Setup', to: ROUTES.itemSetup },
    ],
  },
  {
    id: 'customers', label: 'Customers', icon: UserRound,
    items: [{ id: 'customer-list', permission: 'customer.view', label: 'Customers', to: ROUTES.customers, add: { to: `${ROUTES.customers}?new=1`, label: 'New customer', permission: 'customer.add' } }],
  },
  {
    id: 'reports', label: 'Reports', icon: BarChart3,
    items: [
      { id: 'sales-report', permission: 'report.view', label: 'Sales Report', to: ROUTES.salesReport },
      { id: 'item-report', permission: 'report.view', label: 'Best-Selling Items', to: ROUTES.itemReport },
      { id: 'tax-report', permission: 'report.view', label: 'Tax Report', to: ROUTES.taxReport },
      { id: 'profit-report', permission: 'report.view', label: 'Profit', to: ROUTES.profitReport },
      { id: 'cashier-report', permission: 'report.view', label: 'Sales by Cashier', to: ROUTES.cashierReport },
      { id: 'stock-report', permission: 'report.view', label: 'Stock Value', to: ROUTES.stockReport },
    ],
  },
  {
    id: 'accounts', label: 'Accounts', icon: Landmark,
    items: [
      { id: 'account-list', permission: 'account.manage', label: 'Accounts', to: ROUTES.accounts, exact: true },
      { id: 'expenses', permission: 'expense.add', label: 'Expenses', to: ROUTES.expenses, add: { to: `${ROUTES.expenses}?new=1`, label: 'New expense' } },
      { id: 'expense-categories', permission: 'expense.add', label: 'Expense Categories', to: ROUTES.expenseCategories },
      { id: 'income', permission: 'income.add', label: 'Income', to: ROUTES.income, add: { to: `${ROUTES.income}?new=1`, label: 'New income' } },
      { id: 'income-categories', permission: 'income.add', label: 'Income Categories', to: ROUTES.incomeCategories },
      { id: 'transfers', permission: 'account.manage', label: 'Money Transfer', to: ROUTES.transfers, add: { to: `${ROUTES.transfers}?new=1`, label: 'New transfer' } },
      { id: 'statement', permission: 'account.manage', label: 'Account Statement', to: ROUTES.statement },
      { id: 'cash-flow', permission: 'account.manage', label: 'Cash Flow', to: ROUTES.cashFlow },
      { id: 'trial-balance', permission: 'account.manage', label: 'Trial Balance', to: ROUTES.trialBalance },
      { id: 'balance-sheet', permission: 'account.manage', label: 'Balance Sheet', to: ROUTES.balanceSheet },
    ],
  },
];

/** Opens from the account menu. */
export const SETTINGS_AREA: NavArea = {
  id: 'settings', label: 'Settings', icon: Settings,
  items: [
    { id: 'all-settings', permission: 'staff.manage', label: 'All Settings', to: ROUTES.settings, exact: true },
    {
      id: 'settings-business', label: 'Business', icon: Building2,
      children: [
        { id: 'business-profile', permission: 'business.manage', label: 'Business Profile', to: ROUTES.businessProfile },
        { id: 'stores', permission: 'business.manage', label: 'Stores', to: ROUTES.stores, add: { to: ROUTES.newStore, label: 'New store' } },
        { id: 'subscription', permission: 'business.manage', label: 'Subscription', to: ROUTES.subscription },
        { id: 'download-data', permission: 'business.manage', label: 'Download Data', to: ROUTES.downloadData },
      ],
    },
    {
      id: 'settings-users', label: 'Users & Roles', icon: Users,
      children: [
        { id: 'users', permission: 'staff.manage', label: 'Users', to: ROUTES.users, add: { to: ROUTES.inviteUsers, label: 'Invite users' } },
        { id: 'roles', permission: 'staff.manage', label: 'Roles', to: ROUTES.roles },
      ],
    },
    { id: 'settings-taxes', label: 'Taxes', icon: Percent, children: [{ id: 'taxes', permission: 'business.manage', label: 'Taxes', to: ROUTES.taxes }] },
    { id: 'settings-general', label: 'Billing', icon: FileText, children: [{ id: 'billing-preferences', permission: 'business.manage', label: 'Billing Preferences', to: ROUTES.billingPreferences }] },
  ],
};

/** Opens from the account menu too. For everyone, whatever their role. */
export const RELEASES_AREA: NavArea = {
  id: 'releases', label: "What's New", icon: Megaphone,
  items: [
    { id: 'version-history', label: 'Version History', to: ROUTES.versions },
    { id: 'roadmap', label: 'Upcoming Versions', to: ROUTES.roadmap },
  ],
};

const ALL_AREAS = [...NAV_AREAS, SETTINGS_AREA, RELEASES_AREA];

export const pagesOf = (items: NavItem[]): NavItem[] => items.flatMap((item) => (item.children ? pagesOf(item.children) : [item]));

export const APP_NAV = ALL_AREAS;
export const ALL_PAGES = pagesOf(ALL_AREAS.flatMap((area) => area.items));
/** The area a path belongs to. Undefined: a page of the account. */
export const areaOf = (path: string) => ALL_AREAS.find(({ items }) => items.some((item) => isActive(item, path)));
/** The first page of an area, which its name opens. */
export const firstPage = (area: NavArea) => pagesOf(area.items)[0]?.to ?? ROUTES.home;
