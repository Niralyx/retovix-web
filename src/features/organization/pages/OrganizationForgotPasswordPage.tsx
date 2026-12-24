import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { Form, FormField } from '@/components/form';
import { Button } from '@/components/ui/button';
import { EmailInput } from '@/components/ui/fields';
import { ROUTES } from '@/config/routes';
import { organizationService } from '../services/organization.service';
import { emailRules } from '../utils/rules';

/** The same answer whether or not the account exists. */
export function OrganizationForgotPasswordPage() {
  const [sentTo, setSentTo] = useState('');
  const form = useForm({ defaultValues: { email: '' } });

  return (
    <AuthLayout>
      <h2 className="text-lg font-bold text-foreground">{sentTo ? 'Check your email' : 'Forgot password'}</h2>
      {sentTo ? (
        <p role="status" className="mt-2 text-sm text-muted">
          If {sentTo} has an account, we sent a link to it. The link works for 30 minutes.
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs text-muted">We will email you a link to set a new one.</p>
          <Form
            form={form}
            onSubmit={async ({ email }) => {
              await organizationService.forgotPassword(email);
              setSentTo(email);
            }}
            className="mt-4 gap-3"
          >
            <FormField control={form.control} name="email" rules={emailRules}
              render={(field) => (
                <EmailInput {...field} showIcon clearable label="Email" hideLabel placeholder="you@company.com" autoComplete="username" required />
              )} />
            <Button type="submit" fullWidth isLoading={form.formState.isSubmitting}>Send link</Button>
          </Form>
        </>
      )}
      <Link to={ROUTES.login} className="mt-4 inline-block text-xs font-medium text-primary hover:underline">Back to sign in</Link>
    </AuthLayout>
  );
}
