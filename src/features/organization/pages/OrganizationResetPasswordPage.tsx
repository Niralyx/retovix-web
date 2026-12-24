import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { Form, FormField } from '@/components/form';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/fields';
import { ROUTES } from '@/config/routes';
import { session } from '@/services/session';
import { organizationService } from '../services/organization.service';
import { newPasswordRules } from '../utils/rules';

/** Opened from the email with ?token=… */
export function OrganizationResetPasswordPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('token') ?? '');
  const form = useForm({ defaultValues: { password: '', repeat: '' } });

  // The token must not stay in the address bar, the history or a screenshot.
  const inAddress = params.has('token');
  useEffect(() => {
    if (inAddress) setParams({}, { replace: true });
  }, [inAddress, setParams]);

  return (
    <AuthLayout>
      <h2 className="text-lg font-bold text-foreground">{token ? 'Set a new password' : 'This link does not work'}</h2>
      {token ? (
        <Form
          form={form}
          onSubmit={async ({ password }) => {
            await organizationService.resetPassword(token, password);
            // The server ended every session of this account.
            session.end();
            await navigate(ROUTES.login, { replace: true, state: { message: 'Password changed. Sign in with the new one.' } });
          }}
          className="mt-4 gap-3"
        >
          <FormField control={form.control} name="password" rules={newPasswordRules}
            render={(field) => <PasswordInput {...field} showIcon label="New password" autoComplete="new-password" required />} />
          <FormField control={form.control} name="repeat"
            rules={{ validate: (value, all) => value === all.password || 'The passwords are not the same' }}
            render={(field) => <PasswordInput {...field} showIcon label="Repeat the password" autoComplete="new-password" required />} />
          <Button type="submit" fullWidth isLoading={form.formState.isSubmitting}>Save password</Button>
        </Form>
      ) : (
        <p className="mt-2 text-sm text-muted">It may be old or already used.</p>
      )}
      <Link to={ROUTES.forgotPassword} className="mt-4 inline-block text-xs font-medium text-primary hover:underline">Get a new link</Link>
    </AuthLayout>
  );
}
