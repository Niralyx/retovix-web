import { useNavigate } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useOnboardingWizard } from '@/features/onboarding';
import { useGstSettings, useTaxRates } from '@/features/taxes/hooks/useTaxes';
import { ItemForm } from '../components/ItemForm';

export function NewItemPage() {
  const navigate = useNavigate();
  const setup = useOnboardingWizard();
  const gst = useGstSettings();
  const taxes = useTaxRates();
  const queries = [setup, gst, taxes];
  const data = setup.data && gst.data && taxes.data && { setup: setup.data, taxes: gst.data.registered ? taxes.data : null };
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`New Item · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={queries.some((query) => query.isLoading)} error={queries.find((query) => query.error)?.error} onRetry={() => queries.forEach((query) => void query.refetch())}>
        {(ready) => (
          <ItemForm
            currency={ready.setup.currencyTax.currency || 'INR'}
            categories={ready.setup.catalog.categories}
            taxes={ready.taxes}
            onClose={() => void navigate(ready.setup.completed ? ROUTES.items : ROUTES.gettingStarted)}
            // TODO: send the item when the items API exists.
            onSave={() => void toast.info('The form is filled in correctly, but items cannot be saved yet. Nothing was stored.')}
          />
        )}
      </AsyncView>
    </div>
  );
}
