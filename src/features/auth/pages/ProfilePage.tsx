import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { EmailInput, Input, PhoneInput, phoneRule } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { MyDevices } from '../components/MyDevices';
import { useAuth } from '../hooks/auth-context';
import { accountService } from '../services/account.service';

/** The person's own name, phone and password, whatever their role in the shop. */
export function ProfilePage() {
  return (
    <div className="min-h-full bg-surface">
      <title>{`My Profile · ${appConfig.name}`}</title>
      <PageBar title="My Profile" />
      <div className="max-w-5xl divide-y divide-line px-4 pb-10 md:px-6">
        <Section title="Personal details" hint="Your name is printed on the bills you make."><DetailsForm /></Section>
        <Section title="Password" hint="Your other devices are signed out after a change."><ChangePasswordForm /></Section>
        <Section title="My devices" hint="Where you are signed in. If you do not know a device, sign it out and change your password."><MyDevices /></Section>
      </div>
    </div>
  );
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="grid gap-x-8 gap-y-4 py-6 md:grid-cols-[16rem_minmax(0,28rem)]">
    <div><h2 className="text-base font-semibold">{title}</h2>{hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}</div>
    <div>{children}</div>
  </section>
);

function DetailsForm() {
  const { user, updateUser } = useAuth();
  const form = useForm({ defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '' } });
  return (
    <Form
      form={form}
      className="gap-4"
      onSubmit={async ({ name, phone }) => {
        const saved = await accountService.saveProfile({ name: name.trim(), ...(phone && { phone }) });
        updateUser({ name: saved.name, phone: saved.phone });
        form.reset({ name: saved.name, phone: saved.phone });
        toast.success('Profile saved');
      }}
    >
      <EmailInput label="Email" value={user?.email ?? ''} helperText="You sign in with this address. It cannot be changed yet." disabled />
      <FormField control={form.control} name="name" rules={{ validate: (name) => Boolean(name.trim()) || 'Enter your name' }} render={(field) => <Input {...field} label="Name" placeholder="Enter your full name" autoComplete="name" maxLength={100} required />} />
      <FormField control={form.control} name="phone" rules={{ validate: phoneRule() }} render={(field) => <PhoneInput {...field} label="Phone" optionalText="optional" defaultCountry="IN" />} />
      <FormActions submitLabel="Save" />
    </Form>
  );
}
