import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImportWizard } from '@/features/import';
import { AsyncView } from '@/components/shared/states';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useSettingUp } from '@/features/onboarding';
import { useGstSettings, useTaxRates } from '@/features/taxes/hooks/useTaxes';
import { itemImport } from '../data/item-import';

export function ImportItemsPage() {
  const navigate = useNavigate();
  const settingUp = useSettingUp();
  const gst = useGstSettings();
  const taxes = useTaxRates();
  const queries = [gst, taxes];
  const config = useMemo(() => (gst.data && taxes.data ? itemImport(gst.data.registered ? taxes.data.rates : null) : undefined), [gst.data, taxes.data]);
  return (
    <>
      <title>{`Import Items · ${appConfig.name}`}</title>
      <AsyncView data={config} isLoading={queries.some((query) => query.isLoading)} error={queries.find((query) => query.error)?.error} onRetry={() => queries.forEach((query) => void query.refetch())}>
        {(ready) => (
          <ImportWizard
            config={ready}
            onClose={() => void navigate(settingUp ? ROUTES.gettingStarted : ROUTES.items)}
          />
        )}
      </AsyncView>
    </>
  );
}
