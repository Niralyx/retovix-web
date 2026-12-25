import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { EmailInput, Input, PhoneInput, phoneRule } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { useAuth } from '../hooks/auth-context';
import { accountService } from '../services/account.service';

/** The person's own name, phone and password, whatever their role in the shop. */
export function ProfilePage() {
  return (
    <div className="min-h-full bg-surface">
      <title>{`My Profile · ${appConfig.name}`}</title>
      <div className="flex max-w-4xl flex-col gap-10 px-4 pt-6 pb-32 md:px-6">
        <h1 className="text-xl font-semibold">My Profile</h1>
        <Section title="Personal details"><DetailsForm /></Section>
        <Section title="Password" hint="Your other devices are signed out after a change."><ChangePasswordForm /></Section>
      </div>
    </div>
  );
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section>
    <h2 className="text-base font-medium">{title}</h2>
    {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

function DetailsForm() {
  const { user, updateUser } = useAuth();
  const form = useForm({ defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '' } });
  return (
    <Form
      form={form}
      className="max-w-md"
      onSubmit={async ({ name, phone }) => {
        const saved = await accountService.saveProfile({ name: name.trim(), ...(phone && { phone }) });
        updateUser({ name: saved.name, phone: saved.phone });
        form.reset({ name: saved.name, phone: saved.phone });
        toast.success('Profile saved');
      }}
    >
      <EmailInput label="Email" value={user?.email ?? ''} helperText="You sign in with this address. It cannot be changed yet." disabled />
      <FormField control={form.control} name="name" rules={{ validate: (name) => Boolean(name.trim()) || 'Enter your name' }} render={(field) => <Input {...field} label="Name" autoComplete="name" maxLength={100} required />} />
      <FormField control={form.control} name="phone" rules={{ validate: phoneRule() }} render={(field) => <PhoneInput {...field} label="Phone" optionalText="optional" defaultCountry="IN" />} />
      <FormActions submitLabel="Save" />
    </Form>
  );
}
