import { appConfig } from '@/config/app.config';

export const formatMoment = (iso: string) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
export const formatCount = (count: number) => new Intl.NumberFormat(appConfig.locale).format(count);
