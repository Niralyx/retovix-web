import { useMemo } from 'react';
import { appConfig } from '@/config/app.config';
import { useOnboardingWizard } from './useOnboarding';

/** The currency of the open business, and its amounts as text: "₹1,187.50". */
export function useMoney() {
  const currency = useOnboardingWizard().data?.currencyTax.currency || appConfig.currency;
  return useMemo(() => {
    const format = new Intl.NumberFormat(appConfig.locale, { style: 'currency', currency });
    return { currency, format: (amount: number) => format.format(amount) };
  }, [currency]);
}
