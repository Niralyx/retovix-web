import { ROUTES } from '@/config/routes';

export interface ChecklistStep {
  step: number;
  /** In the list on the left. */
  label: string;
  title: string;
  text: string;
  action: string;
  /** Beside the main action, after "Or". */
  other?: 'skip';
  /** The quicker way, before the main action. */
  bulk?: { text: string; action: string; to: string };
  /** The page where it is done. */
  to: string;
  /** Instead of the usual boxes. */
  picture?: string;
  /** The link leads to another step or to a page. */
  tip?: { text: string; link: string } & ({ step: number; to?: never } | { to: string; step?: never });
}

/** The setup steps in the order of the API, which counts them from 1. */
export const CHECKLIST: ChecklistStep[] = [
  { step: 1, label: 'Create a Store', title: 'Create a Store', action: 'Manage Business Profile', to: ROUTES.businessProfile, picture: '/images/setup-store.svg',
    text: 'Mention your business details like Name, Business Type, Logo, Time Zone, Currency, etc., to incorporate into your transactions.',
    tip: { text: 'To add your employees as users, send them an invitation.', link: 'Invite Users', to: ROUTES.inviteUsers } },
  { step: 2, label: 'Configure tax settings', title: 'Configure tax settings', action: 'Configure GST Settings', to: ROUTES.gstSettings, picture: '/images/setup-tax.svg',
    text: 'To determine the tax calculation in your transactions as per the norms of GST, configure the GST settings like GST registration, GSTIN number, etc.',
    tip: { text: 'To apply the same GST rate to the majority of items, map the default tax rate accordingly.', link: 'Set Default Tax', to: `${ROUTES.taxRates}?default=1` } },
  { step: 3, label: 'Build your inventory', title: 'Build your inventory', action: 'Add Item', to: ROUTES.newItem,
    text: 'Create the items and services of your business one by one.',
    bulk: { text: 'Bring in all your items and services at once from a .csv, .tsv or .xlsx file.', action: 'Import Items', to: ROUTES.importItems },
    tip: { text: 'For precise inventory management, activate batch tracking and serial number tracking.', link: 'Configure Item Preferences', to: ROUTES.storePreferences } },
  { step: 4, label: 'Stock up your inventory', title: 'Stock up your inventory', action: 'Add Stock', other: 'skip', to: `${ROUTES.newAdjustment}?reason=opening`,
    text: 'Enter how many of each item are on your shelves today, and what they cost you.',
    bulk: { text: 'Bring in the stock of all your items at once from a .csv, .tsv or .xlsx file.', action: 'Import Opening Stock', to: ROUTES.importOpeningStock },
    tip: { text: 'Stock is entered for the items of the step before.', link: 'Build your inventory', step: 3 } },
  { step: 5, label: 'Manage store preferences', title: 'Manage store preferences', action: 'Set Preferences', to: ROUTES.storePreferences,
    text: 'Switch on what your kind of shop needs, such as expiry dates, warranty or production. Billing and stock are always on.' },
  { step: 6, label: 'Set up POS register', title: 'Set up POS register', action: 'Set up Register', other: 'skip', to: `${ROUTES.registers}?new=1`,
    text: 'Add the billing counters of your store, so that each cashier opens and closes with their own cash.' },
  { step: 7, label: 'Set up mobile store', title: 'Set up mobile store', action: 'Set up Mobile Store', other: 'skip', to: ROUTES.mobileStore,
    text: 'Give your customers an app to see your items and order from their phone.' },
  { step: 8, label: 'Invite your team', title: 'Invite your team', action: 'Invite Users', other: 'skip', to: ROUTES.inviteUsers,
    text: 'Give your managers and cashiers their own sign-in. Each gets an email, and sees only what their role needs.' },
];
