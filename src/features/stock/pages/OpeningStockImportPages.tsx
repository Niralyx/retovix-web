import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { ImportHistoryPage, ImportResultPage, ImportWizard } from '@/features/import';
import { useSettingUp } from '@/features/onboarding';
import { OPENING_STOCK_IMPORT, openingStockImport } from '../data/opening-stock-import';
import { useStockOptions } from '../hooks/useStock';

export function ImportOpeningStockPage() {
  const navigate = useNavigate();
  const settingUp = useSettingUp();
  const options = useStockOptions();
  const branches = options.data?.branches;
  const config = useMemo(() => branches && openingStockImport(branches), [branches]);
  return (
    <>
      <title>{`Import Opening Stock · ${appConfig.name}`}</title>
      <AsyncView data={config} isLoading={options.isLoading} error={options.error} onRetry={() => void options.refetch()}>
        {(ready) => <ImportWizard config={ready} onClose={() => void navigate(settingUp ? ROUTES.gettingStarted : ROUTES.adjustments)} />}
      </AsyncView>
    </>
  );
}
export const OpeningStockImportHistoryPage = () => <ImportHistoryPage module={OPENING_STOCK_IMPORT} />;
export const OpeningStockImportResultPage = () => <ImportResultPage module={OPENING_STOCK_IMPORT} />;
