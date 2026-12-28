import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { ImportHistoryPage, ImportResultPage, ImportWizard } from '@/features/import';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { CUSTOMER_IMPORT, customerImport } from '../data/customer-import';

export function ImportCustomersPage() {
  const navigate = useNavigate();
  const country = useCurrentOrganization()?.country;
  const config = useMemo(() => country && customerImport(country), [country]);
  return (
    <>
      <title>{`Import Customers · ${appConfig.name}`}</title>
      {config && <ImportWizard config={config} onClose={() => void navigate(ROUTES.customers)} />}
    </>
  );
}
export const CustomerImportHistoryPage = () => <ImportHistoryPage module={CUSTOMER_IMPORT} />;
export const CustomerImportResultPage = () => <ImportResultPage module={CUSTOMER_IMPORT} />;
