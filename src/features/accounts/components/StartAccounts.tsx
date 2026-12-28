import { useForm } from 'react-hook-form';
import { Form, FormBody, FormField, FormFooter, FormGrid, FormSection } from '@/components/form';
import { Button } from '@/components/ui/button';
import { CurrencyInput, DatePicker, Input } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { useMoney } from '@/features/onboarding';
import { useChangeAccounts } from '../hooks/useAccounts';
import { accountsService } from '../services/accounts.service';
import { last4Rule, LOWEST } from './account-kinds';

interface Values {
  startDate: string | null;
  cashBalance: number | null;
  bankName: string;
  bankLast4: string;
  bankBalance: number | null;
}

/** The first visit: how much money is there. */
export function StartAccounts({ today }: { today: string }) {
  const change = useChangeAccounts();
  const { currency } = useMoney();
  const form = useForm<Values>({ defaultValues: { startDate: today, cashBalance: null, bankName: '', bankLast4: '', bankBalance: null } });
  const { control } = form;
  return (
    <Form
      form={form} className="flex-1 gap-0"
      onSubmit={async ({ startDate, cashBalance, bankName, bankLast4, bankBalance }) => {
        await change.mutateAsync(() => accountsService.start({ startDate: startDate ?? '', cashBalance: cashBalance ?? 0, bankName: bankName.trim(), bankLast4: bankLast4.trim(), bankBalance: bankBalance ?? 0 }));
        toast.success('Your accounts are ready.');
      }}
    >
      <FormBody>
        <FormSection title="Start" description="Tell us how much money you have. From then on, bills, refunds and register closings change the balances on their own.">
          <FormGrid>
            <FormField control={control} name="startDate" rules={{ required: 'Choose the start date' }} render={(field) => <DatePicker {...field} label="Start Date" max={today} helperText="A day in the past works too: its bills are counted." required />} />
          </FormGrid>
        </FormSection>
        <FormSection title="Cash" description="All cash of the shop in the morning of that day: registers and safe together.">
          <FormGrid>
            <FormField control={control} name="cashBalance" rules={{ validate: (value) => value !== null || 'Enter the cash, or 0' }} render={(field) => <CurrencyInput {...field} label="Cash in Hand" currency={currency} required />} />
          </FormGrid>
        </FormSection>
        <FormSection title="Bank" description="Card and UPI payments go here. You can add more accounts and change this later.">
          <FormGrid>
            <FormField control={control} name="bankName" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the name of the bank' }} render={(field) => <Input {...field} label="Bank Name" placeholder="e.g. HDFC Bank" maxLength={60} required />} />
            <FormField control={control} name="bankLast4" rules={{ validate: last4Rule }} render={(field) => <Input {...field} label="Last 4 Digits of the Account" placeholder="e.g. 4821" inputMode="numeric" maxLength={4} optionalText="optional" />} />
            <FormField control={control} name="bankBalance" rules={{ validate: (value) => value !== null || 'Enter the balance, or 0' }} render={(field) => <CurrencyInput {...field} label="Bank Balance" currency={currency} min={LOWEST} helperText="In the morning of the start date." required />} />
          </FormGrid>
        </FormSection>
      </FormBody>
      <FormFooter><Button type="submit" isLoading={change.isPending}>Start Accounts</Button></FormFooter>
    </Form>
  );
}
