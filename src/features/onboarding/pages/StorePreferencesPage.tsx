import { useState } from 'react';
import { FormFooter } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { getErrorMessage } from '@/services/api-error';
import { useOnboardingWizard, useSaveOnboarding } from '../hooks/useOnboarding';
import { onboardingService } from '../services/onboarding.service';
import type { OnboardingState } from '../types/onboarding.types';

/** What the shop needs besides billing and stock. Also a step of the setup. */
export function StorePreferencesPage() {
  const setup = useOnboardingWizard();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Store Preferences · ${appConfig.name}`}</title>
      <header className="flex min-h-header shrink-0 items-center border-b border-line px-4 md:px-6"><h1 className="text-lg font-medium">Store Preferences</h1></header>
      <AsyncView data={setup.data} isLoading={setup.isLoading} error={setup.error} onRetry={() => void setup.refetch()}>
        {(state) => <Preferences state={state} />}
      </AsyncView>
    </div>
  );
}

function Preferences({ state: { modules, businessType } }: { state: OnboardingState }) {
  const save = useSaveOnboarding();
  const [enabled, setEnabled] = useState(() => modules.filter((module) => module.enabled).map((module) => module.code));
  const submit = () =>
    save.mutate(() => onboardingService.saveModules(enabled), {
      onSuccess: () => void toast.success('Store preferences saved.'),
      onError: (error) => void toast.error(getErrorMessage(error)),
    });
  return (
    <>
      <div className="flex max-w-4xl flex-col gap-5 px-4 pt-6 pb-32 md:px-6">
        <p className="text-sm text-muted">Billing, stock, purchases, customers and reports are always on. Switch on what else your shop needs.</p>
        {businessType === 'crackers' && <Alert variant="warning" title="Online orders">Cracker shops cannot take payment online. Customers can only send an enquiry.</Alert>}
        <ul className="divide-y divide-line rounded-md border border-line">
          {modules.map(({ code, name, description, suggested }) => (
            <li key={code} className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{name}{suggested && <Badge variant="info">Suggested</Badge>}</p>
                <p className="mt-1 text-sm text-muted">{description}</p>
              </div>
              <div className="shrink-0"><Switch label={name} hideLabel value={enabled.includes(code)} onChange={(on) => setEnabled(on ? [...enabled, code] : enabled.filter((other) => other !== code))} /></div>
            </li>
          ))}
        </ul>
      </div>
      <FormFooter>
        <Button isLoading={save.isPending} onClick={submit}>Save</Button>
        <SetupLink />
      </FormFooter>
    </>
  );
}
