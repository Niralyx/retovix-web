import { Send } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Form, FormField, FormSection } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { EmailInput, Input, NumberInput, RadioGroup, Switch, type Option } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/services/api-error';
import { useSendTestEmail } from '../../hooks/useOnboarding';
import type { EmailSenderData } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

const MODE_OPTIONS: Option<'platform' | 'custom'>[] = [
  { value: 'platform', label: 'Use Retovix Platform SMTP (recommended to start)' },
  { value: 'custom', label: 'Connect your shop custom SMTP server' },
];

interface Props {
  initial: EmailSenderData;
  isSaving: boolean;
  onBack: () => void;
  onSkip: () => void;
  onSave: (values: EmailSenderData) => Promise<void>;
}

export function StepEmailSender({ initial, isSaving, onBack, onSkip, onSave }: Props) {
  const form = useForm<EmailSenderData>({ defaultValues: initial });
  const mode = useWatch({ control: form.control, name: 'mode' });
  const fromEmail = useWatch({ control: form.control, name: 'fromEmail' });
  const [testDone, setTestDone] = useState(Boolean(initial.testSent));
  const testEmail = useSendTestEmail();

  const sendTest = async () => {
    const target = fromEmail || 'owner@yourshop.com';
    try {
      await testEmail.mutateAsync(target);
      setTestDone(true);
      toast.success(`Test email queued to ${target}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <Form form={form} onSubmit={(values) => onSave({ ...values, testSent: testDone, skipped: false })}>
      <FormSection
        title="Invoice & receipt email sender"
        description="Customers receive receipts and credit statements from this sender."
        columns={1}
      >
        <FormField
          control={form.control}
          name="mode"
          render={(field) => (
            <RadioGroup
              value={field.value}
              onChange={(v) => field.onChange(v ?? 'platform')}
              label="Email delivery mode"
              options={MODE_OPTIONS}
              variant="card"
            />
          )}
        />
      </FormSection>

      {mode === 'platform' ? (
        <Alert variant="info">
          Platform SMTP works out of the box with no setup. You can add your own shop domain SMTP (with SPF/DKIM) later in Business Settings.
        </Alert>
      ) : (
        <FormSection title="Custom SMTP server" columns={2}>
          <FormField
            control={form.control}
            name="host"
            rules={{ required: 'Enter SMTP host' }}
            render={(field) => <Input {...field} label="SMTP host" placeholder="smtp.yourshop.com" required />}
          />
          <FormField
            control={form.control}
            name="port"
            rules={{ required: 'Enter port' }}
            render={(field) => <NumberInput {...field} label="Port" placeholder="587" min={1} max={65535} hideStepper required />}
          />
          <FormField
            control={form.control}
            name="username"
            rules={{ required: 'Enter SMTP username' }}
            render={(field) => <Input {...field} label="Username" placeholder="invoices@yourshop.com" required />}
          />
          <FormField
            control={form.control}
            name="fromName"
            rules={{ required: 'Enter sender name' }}
            render={(field) => <Input {...field} label="Sender name" placeholder="Siva Bakery & Sweets" required />}
          />
          <FormField
            control={form.control}
            name="fromEmail"
            rules={{ required: 'Enter sender email' }}
            render={(field) => <EmailInput {...field} showIcon clearable label="From email" placeholder="invoices@yourshop.com" required />}
          />
          <FormField
            control={form.control}
            name="secure"
            render={(field) => (
              <Switch {...field} label="Use TLS / STARTTLS" description="Encrypt outbound SMTP traffic." />
            )}
          />
        </FormSection>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-subtle/60 p-3.5">
        <div className="text-xs text-muted">
          {testDone ? 'Last test email succeeded.' : 'Optional: verify delivery before continuing.'}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          leftIcon={Send}
          isLoading={testEmail.isPending}
          onClick={() => void sendTest()}
        >
          Send test email
        </Button>
      </div>

      <StepActions onBack={onBack} onSkip={onSkip} isSaving={isSaving} />
    </Form>
  );
}
