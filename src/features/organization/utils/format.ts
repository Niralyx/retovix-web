import { appConfig } from '@/config/app.config';

export const formatMinor = (minor: number, currency: string) =>
  new Intl.NumberFormat(appConfig.locale, { style: 'currency', currency, maximumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100);

export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso));

export const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'U';

/** The address as it is printed: street, second line, then city, state and postal code. */
export const addressLines = ({ street, line2, city, state, postalCode }: Record<'street' | 'line2' | 'city' | 'state' | 'postalCode', string>) =>
  [street, line2, [city, [state, postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ')].map((line) => line.trim()).filter(Boolean);
