import { useState } from 'react';
import { FormBody, FormFooter, FormSection, Preview } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { Slip, SlipPart, SlipRow } from '@/components/shared/receipt';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { useMoney } from '@/features/onboarding';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { getErrorMessage } from '@/services/api-error';
import { useBillingSettings, useSaveBillingSettings } from '../hooks/useSales';
import type { BillingSettings } from '../services/sales.service';

export function BillingPreferencesPage() {
  const settings = useBillingSettings();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Billing Preferences · ${appConfig.name}`}</title>
      <PageBar title="Billing Preferences" />
      <AsyncView data={settings.data} isLoading={settings.isLoading} error={settings.error && getErrorMessage(settings.error)} onRetry={() => void settings.refetch()}>
        {(saved) => <Preferences saved={saved} />}
      </AsyncView>
    </div>
  );
}

function Preferences({ saved }: { saved: BillingSettings }) {
  const { format } = useMoney();
  const save = useSaveBillingSettings();
  const [roundTotal, setRoundTotal] = useState(saved.roundTotal);
  const submit = () => save.mutate({ roundTotal }, { onSuccess: () => void toast.success('Billing preferences saved.'), onError: (error) => void toast.error(getErrorMessage(error)) });
  return (
    <>
      <FormBody
        preview={(
          <Preview title="An example">
            <Slip>
              <SlipRow name="Subtotal" value={format(45.5)} />
              {roundTotal && <SlipRow name="Round off" value={`+${format(0.5)}`} />}
              <SlipPart><SlipRow name="Total" value={format(roundTotal ? 46 : 45.5)} strong /></SlipPart>
            </Slip>
          </Preview>
        )}
      >
        <FormSection>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-base font-semibold">Round the total</p>
              <p className="mt-1 text-sm text-muted">A bill of {format(45.5)} becomes {format(46)}. The difference is shown on the bill as “Round off”, and the taxes stay exact. Bills that are saved already do not change.</p>
            </div>
            <div className="shrink-0"><Switch label="Round the total" hideLabel value={roundTotal} onChange={setRoundTotal} /></div>
          </div>
        </FormSection>
      </FormBody>
      <FormFooter><Button isLoading={save.isPending} onClick={submit}>Save</Button><SetupLink /></FormFooter>
    </>
  );
}
