import { Navigate, type RouteObject } from 'react-router-dom';
import { SubscriptionRedirect } from '@/app/pages/SubscriptionRedirect';
import { NotFoundPage } from '@/app/pages/StatusPages';
import { ROUTES } from '@/config/routes';
import type { Permission } from '@/config/permissions';
import { BusinessRoute, PermissionRoute } from '@/features/auth';
import { PlanRoute } from '@/features/organization/components/PlanRoute';
import { onboardingRoutes } from './onboarding.routes';

/** Pages that only some roles may open. */
const needs = (permission: Permission, children: RouteObject[]): RouteObject => ({ element: <PermissionRoute permission={permission} />, children });

/** Pages that not every plan has. */
const onPlan = (feature: 'reports' | 'imports', children: RouteObject[]): RouteObject => ({ element: <PlanRoute feature={feature} />, children });

/** The billing screen fills the window, without the sidebar. */
export const posRoutes: RouteObject[] = [
  {
    element: <BusinessRoute />,
    children: [needs('pos.use', [
      { path: ROUTES.posSession, lazy: async () => ({ Component: (await import('@/features/sales/pages/PosPage')).PosPage }) },
    ])],
  },
];

/** Pages inside the sidebar and navbar. Every page is loaded on demand. */
export const appRoutes: RouteObject[] = [
  {
    element: <BusinessRoute />,
    children: [
      { path: ROUTES.home, lazy: async () => ({ Component: (await import('@/app/pages/HomePage')).HomePage }) },
      { path: ROUTES.profile, lazy: async () => ({ Component: (await import('@/features/auth/pages/ProfilePage')).ProfilePage }) },
      { path: ROUTES.versions, lazy: async () => ({ Component: (await import('@/features/releases/pages/VersionHistoryPage')).VersionHistoryPage }) },
      { path: ROUTES.version, lazy: async () => ({ Component: (await import('@/features/releases/pages/VersionPage')).VersionPage }) },
      { path: ROUTES.roadmap, lazy: async () => ({ Component: (await import('@/features/releases/pages/RoadmapPage')).RoadmapPage }) },
      needs('item.view', [
        { path: ROUTES.items, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ItemsPage')).ItemsPage }) },
      ]),
      needs('stock.view', [
        { path: ROUTES.stockHistory, lazy: async () => ({ Component: (await import('@/features/stock/pages/StockHistoryPage')).StockHistoryPage }) },
      ]),
      needs('item.manage', [
        { path: ROUTES.newItem, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ItemFormPage')).ItemFormPage }) },
        { path: ROUTES.editItem, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ItemFormPage')).ItemFormPage }) },
        { path: ROUTES.labels, lazy: async () => ({ Component: (await import('@/features/labels/pages/LabelsPage')).LabelsPage }) },
        { path: ROUTES.itemSetup, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ItemSetupPage')).ItemSetupPage }) },
        { path: ROUTES.itemSetupList, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ItemSetupPage')).ItemSetupPage }) },
        onPlan('imports', [
          { path: ROUTES.importItems, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ImportItemsPage')).ImportItemsPage }) },
        ]),
        { path: ROUTES.itemImportHistory, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ItemImportPages')).ItemImportHistoryPage }) },
        { path: ROUTES.itemImport, lazy: async () => ({ Component: (await import('@/features/inventory/pages/ItemImportPages')).ItemImportResultPage }) },
      ]),
      needs('cost.view', [
        { path: ROUTES.adjustments, lazy: async () => ({ Component: (await import('@/features/stock/pages/AdjustmentsPage')).AdjustmentsPage }) },
        { path: ROUTES.adjustment, lazy: async () => ({ Component: (await import('@/features/stock/pages/AdjustmentsPage')).AdjustmentsPage }) },
      ]),
      needs('stock.manage', [
        { path: ROUTES.newAdjustment, lazy: async () => ({ Component: (await import('@/features/stock/pages/AdjustmentFormPage')).AdjustmentFormPage }) },
        onPlan('imports', [
          { path: ROUTES.importOpeningStock, lazy: async () => ({ Component: (await import('@/features/stock/pages/OpeningStockImportPages')).ImportOpeningStockPage }) },
        ]),
        { path: ROUTES.openingStockImportHistory, lazy: async () => ({ Component: (await import('@/features/stock/pages/OpeningStockImportPages')).OpeningStockImportHistoryPage }) },
        { path: ROUTES.openingStockImport, lazy: async () => ({ Component: (await import('@/features/stock/pages/OpeningStockImportPages')).OpeningStockImportResultPage }) },
      ]),
      // A list and its details are one page, so opening a row keeps the list where it is.
      needs('sale.view', [
        { path: ROUTES.invoices, lazy: async () => ({ Component: (await import('@/features/sales/pages/InvoicesPage')).InvoicesPage }) },
        { path: ROUTES.invoice, lazy: async () => ({ Component: (await import('@/features/sales/pages/InvoicesPage')).InvoicesPage }) },
        { path: ROUTES.returns, lazy: async () => ({ Component: (await import('@/features/sales/pages/ReturnsPage')).ReturnsPage }) },
        { path: ROUTES.return, lazy: async () => ({ Component: (await import('@/features/sales/pages/ReturnsPage')).ReturnsPage }) },
        { path: ROUTES.sessions, lazy: async () => ({ Component: (await import('@/features/registers/pages/SessionsPage')).SessionsPage }) },
        { path: ROUTES.session, lazy: async () => ({ Component: (await import('@/features/registers/pages/SessionsPage')).SessionsPage }) },
      ]),
      needs('customer.manage', [
        onPlan('imports', [
          { path: ROUTES.importCustomers, lazy: async () => ({ Component: (await import('@/features/customers/pages/CustomerImportPages')).ImportCustomersPage }) },
        ]),
        { path: ROUTES.customerImportHistory, lazy: async () => ({ Component: (await import('@/features/customers/pages/CustomerImportPages')).CustomerImportHistoryPage }) },
        { path: ROUTES.customerImport, lazy: async () => ({ Component: (await import('@/features/customers/pages/CustomerImportPages')).CustomerImportResultPage }) },
      ]),
      needs('customer.view', [
        { path: ROUTES.customers, lazy: async () => ({ Component: (await import('@/features/customers/pages/CustomersPage')).CustomersPage }) },
        { path: ROUTES.customer, lazy: async () => ({ Component: (await import('@/features/customers/pages/CustomersPage')).CustomersPage }) },
      ]),
      needs('report.view', [
        onPlan('reports', [
          { path: ROUTES.salesReport, lazy: async () => ({ Component: (await import('@/features/reports/pages/SalesReportPage')).SalesReportPage }) },
          { path: ROUTES.itemReport, lazy: async () => ({ Component: (await import('@/features/reports/pages/ItemReportPage')).ItemReportPage }) },
          { path: ROUTES.taxReport, lazy: async () => ({ Component: (await import('@/features/reports/pages/TaxReportPage')).TaxReportPage }) },
          { path: ROUTES.cashierReport, lazy: async () => ({ Component: (await import('@/features/reports/pages/CashierReportPage')).CashierReportPage }) },
          needs('cost.view', [
            { path: ROUTES.profitReport, lazy: async () => ({ Component: (await import('@/features/reports/pages/ProfitReportPage')).ProfitReportPage }) },
            { path: ROUTES.stockReport, lazy: async () => ({ Component: (await import('@/features/reports/pages/StockReportPage')).StockReportPage }) },
          ]),
        ]),
      ]),
      needs('expense.add', [
        { path: ROUTES.expenses, lazy: async () => ({ Component: (await import('@/features/money-records/pages/KindPages')).ExpensesPage }) },
        { path: ROUTES.expense, lazy: async () => ({ Component: (await import('@/features/money-records/pages/KindPages')).ExpensesPage }) },
        { path: ROUTES.expenseCategories, lazy: async () => ({ Component: (await import('@/features/money-records/pages/KindPages')).ExpenseCategoriesPage }) },
      ]),
      needs('income.add', [
        { path: ROUTES.income, lazy: async () => ({ Component: (await import('@/features/money-records/pages/KindPages')).IncomePage }) },
        { path: ROUTES.incomeOne, lazy: async () => ({ Component: (await import('@/features/money-records/pages/KindPages')).IncomePage }) },
        { path: ROUTES.incomeCategories, lazy: async () => ({ Component: (await import('@/features/money-records/pages/KindPages')).IncomeCategoriesPage }) },
      ]),
      needs('account.manage', [
        { path: ROUTES.accounts, lazy: async () => ({ Component: (await import('@/features/accounts/pages/AccountsPage')).AccountsPage }) },
        { path: ROUTES.transfers, lazy: async () => ({ Component: (await import('@/features/money-transfers/pages/TransfersPage')).TransfersPage }) },
        { path: ROUTES.transfer, lazy: async () => ({ Component: (await import('@/features/money-transfers/pages/TransfersPage')).TransfersPage }) },
        onPlan('reports', [
          { path: ROUTES.statement, lazy: async () => ({ Component: (await import('@/features/account-reports/pages/StatementPage')).StatementPage }) },
          { path: ROUTES.cashFlow, lazy: async () => ({ Component: (await import('@/features/account-reports/pages/CashFlowPage')).CashFlowPage }) },
          { path: ROUTES.trialBalance, lazy: async () => ({ Component: (await import('@/features/account-reports/pages/TrialBalancePage')).TrialBalancePage }) },
          { path: ROUTES.balanceSheet, lazy: async () => ({ Component: (await import('@/features/account-reports/pages/BalanceSheetPage')).BalanceSheetPage }) },
        ]),
      ]),
      needs('sale.return', [
        { path: ROUTES.newReturn, lazy: async () => ({ Component: (await import('@/features/sales/pages/ReturnFormPage')).ReturnFormPage }) },
      ]),
      needs('pos.use', [
        { path: ROUTES.pos, lazy: async () => ({ Component: (await import('@/features/sales/pages/PosPage')).PosEntryPage }) },
        { path: ROUTES.registers, lazy: async () => ({ Component: (await import('@/features/registers/pages/RegistersPage')).RegistersPage }) },
      ]),
      needs('staff.manage', [
        { path: ROUTES.settings, lazy: async () => ({ Component: (await import('@/app/pages/SettingsPage')).SettingsPage }) },
        { path: ROUTES.users, lazy: async () => ({ Component: (await import('@/features/staff/pages/UsersPage')).UsersPage }) },
        { path: ROUTES.inviteUsers, lazy: async () => ({ Component: (await import('@/features/staff/pages/InviteUsersPage')).InviteUsersPage }) },
        { path: ROUTES.roles, lazy: async () => ({ Component: (await import('@/features/staff/pages/RolesPage')).RolesPage }) },
      ]),
      needs('business.manage', [
        { path: ROUTES.businessProfile, lazy: async () => ({ Component: (await import('@/features/organization/pages/BusinessProfilePage')).BusinessProfilePage }) },
        { path: ROUTES.downloadData, lazy: async () => ({ Component: (await import('@/features/data-export/pages/DownloadDataPage')).DownloadDataPage }) },
        { path: ROUTES.stores, lazy: async () => ({ Component: (await import('@/features/stores/pages/StoresPage')).StoresPage }) },
        { path: ROUTES.newStore, lazy: async () => ({ Component: (await import('@/features/stores/pages/StoreFormPage')).StoreFormPage }) },
        { path: ROUTES.store, lazy: async () => ({ Component: (await import('@/features/stores/pages/StoreFormPage')).StoreFormPage }) },
        {
          path: ROUTES.taxes,
          lazy: async () => ({ Component: (await import('@/features/taxes/components/TaxesLayout')).TaxesLayout }),
          children: [
            { index: true, element: <Navigate to={ROUTES.taxRates} replace /> },
            { path: ROUTES.taxRates, lazy: async () => ({ Component: (await import('@/features/taxes/pages/TaxRatesPage')).TaxRatesPage }) },
            { path: ROUTES.newTaxRate, lazy: async () => ({ Component: (await import('@/features/taxes/pages/TaxRateFormPage')).TaxRateFormPage }) },
            { path: ROUTES.taxRate, lazy: async () => ({ Component: (await import('@/features/taxes/pages/TaxRateFormPage')).TaxRateFormPage }) },
            { path: ROUTES.gstSettings, lazy: async () => ({ Component: (await import('@/features/taxes/pages/GstSettingsPage')).GstSettingsPage }) },
          ],
        },
        { path: ROUTES.billingPreferences, lazy: async () => ({ Component: (await import('@/features/sales/pages/BillingPreferencesPage')).BillingPreferencesPage }) },
        { path: ROUTES.subscription, element: <SubscriptionRedirect /> },
        ...onboardingRoutes,
      ]),
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];
