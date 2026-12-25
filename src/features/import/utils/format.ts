import { appConfig } from '@/config/app.config';

export { formatMoment } from '@/utils/date';
export const formatCount = (count: number) => new Intl.NumberFormat(appConfig.locale).format(count);
