import { useState } from 'react';
import { FormBody, FormFooter, FormSection, Preview } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { Slip, SlipPart, SlipRow } from '@/components/shared/receipt';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input, PercentInput, RadioGroup, Switch } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { useMoney } from '@/features/onboarding';
import { LAST_LINE, PAPER_WIDTH } from '@/features/organization/hooks/useReceipt';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { getErrorMessage } from '@/services/api-error';
import { useBillingSettings, useSaveBillingSettings } from '../hooks/useSales';
import type { BillingSettings } from '../services/sales.service';

const PAPERS = [{ value: '80', label: '80 mm' }, { value: '58', label: '58 mm' }];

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
  const [limited, setLimited] = useState(saved.discountLimit !== null);
  const [limit, setLimit] = useState(saved.discountLimit);
  const [paper, setPaper] = useState(saved.paper);
  const [lastLine, setLastLine] = useState(saved.lastLine);
  const [error, setError] = useState<string>();
  const submit = () => {
    const missing = limited && limit === null;
    setError(missing ? 'Enter 0 to 100 percent' : undefined);
    if (!missing) store();
  };
  const store = () => save.mutate({ roundTotal, discountLimit: limited ? limit : null, paper, lastLine: lastLine.trim() }, { onSuccess: () => void toast.success('Billing preferences saved.'), onError: (error) => void toast.error(getErrorMessage(error)) });
  return (
    <>
      <FormBody
        preview={(
          <Preview title="An example">
            <div className={`${PAPER_WIDTH[paper]} max-w-full`}><Slip>
              <SlipRow name="Subtotal" value={format(45.5)} />
              {roundTotal && <SlipRow name="Round off" value={`+${format(0.5)}`} />}
              <SlipPart><SlipRow name="Total" value={format(roundTotal ? 46 : 45.5)} strong /></SlipPart>
              {lastLine.trim() && <SlipPart><p className="text-center break-words">{lastLine}</p></SlipPart>}
            </Slip></div>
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
        <FormSection>
          <div>
            <p className="text-base font-semibold">Receipt</p>
            <p className="mt-1 text-sm text-muted">For bills, returns and register closings. The printer needs the same paper size in its own settings.</p>
          </div>
          <div className="flex flex-col gap-4">
            <RadioGroup label="Paper" direction="horizontal" variant="segmented" options={PAPERS} value={String(paper)} onChange={(value) => setPaper(value === '58' ? 58 : 80)} />
            <Input label="Last Line" placeholder={LAST_LINE} value={lastLine} onChange={(event) => setLastLine(event.target.value)} maxLength={120} optionalText="optional" helperText="Printed at the end of every bill. Leave it empty to print nothing there." />
          </div>
        </FormSection>
        <FormSection>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-base font-semibold">Limit the discount of cashiers</p>
              <p className="mt-1 text-sm text-muted">Cashiers cannot give more than this, on an item or on the whole bill. Owners and managers have no limit.</p>
            </div>
            <div className="shrink-0"><Switch label="Limit the discount of cashiers" hideLabel value={limited} onChange={setLimited} /></div>
          </div>
          {limited && (
            <PercentInput
              label="Highest Discount" placeholder="e.g. 10" value={limit} error={error} required className="mt-4 w-full sm:w-60" helperText="Enter 0 if cashiers give no discounts."
              onChange={(value) => { setLimit(value); setError(undefined); }}
            />
          )}
        </FormSection>
      </FormBody>
      <FormFooter><Button isLoading={save.isPending} onClick={submit}>Save</Button><SetupLink /></FormFooter>
    </>
  );
}
