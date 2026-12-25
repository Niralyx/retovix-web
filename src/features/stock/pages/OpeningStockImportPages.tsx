import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { ImportHistoryPage, ImportResultPage, ImportWizard } from '@/features/import';
import { useOnboardingWizard } from '@/features/onboarding';
import { OPENING_STOCK_IMPORT, openingStockImport } from '../data/opening-stock-import';
import { useStockOptions } from '../hooks/useStock';

export function ImportOpeningStockPage() {
  const navigate = useNavigate();
  const setup = useOnboardingWizard();
  const options = useStockOptions();
  const queries = [setup, options];
  const branches = options.data?.branches;
  const config = useMemo(() => branches && openingStockImport(branches), [branches]);
  return (
    <>
      <title>{`Import Opening Stock · ${appConfig.name}`}</title>
      <AsyncView data={setup.data && config} isLoading={queries.some((query) => query.isLoading)} error={queries.find((query) => query.error)?.error} onRetry={() => queries.forEach((query) => void query.refetch())}>
        {(ready) => <ImportWizard config={ready} onClose={() => void navigate(setup.data?.completed ? ROUTES.adjustments : ROUTES.gettingStarted)} />}
      </AsyncView>
    </>
  );
}
export const OpeningStockImportHistoryPage = () => <ImportHistoryPage module={OPENING_STOCK_IMPORT} />;
export const OpeningStockImportResultPage = () => <ImportResultPage module={OPENING_STOCK_IMPORT} />;
