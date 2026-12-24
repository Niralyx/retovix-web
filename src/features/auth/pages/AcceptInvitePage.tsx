import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, FormActions, FormField } from '@/components/form';
import { Input, PasswordInput } from '@/components/ui/fields';
import { ROUTES } from '@/config/routes';
import { AuthPage, TextLink } from '../components/AuthPage';
import { accountService } from '../services/account.service';
import { authText, newPasswordRules, repeatRules } from '../utils/auth-rules';

/** Activated from an invitation email sent when an admin provisions a tenant or invites staff. */
export function AcceptInvitePage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('token') ?? '');
  const form = useForm({ defaultValues: { name: '', password: '', repeat: '' } });

  const inAddress = params.has('token');
  useEffect(() => {
    if (inAddress) setParams({}, { replace: true });
  }, [inAddress, setParams]);

  if (!token) {
    return (
      <AuthPage
        title="Invitation link is invalid"
        description="This invite link may be incomplete or expired. Ask your Retovix contact or shop administrator for a new invite."
        footer={<TextLink to={ROUTES.login}>Back to sign in</TextLink>}
      />
    );
  }

  return (
    <AuthPage
      title="Accept workspace invite"
      description="Set up your password to open your provisioned Retovix POS workspace."
      footer={<>Already have an account? <TextLink to={ROUTES.login}>Sign in</TextLink></>}
    >
      <Form
        form={form}
        onSubmit={async ({ name, password }) => {
          await accountService.acceptInvitation({ token, name, password });
          await navigate(ROUTES.login, {
            replace: true,
            state: { message: 'Invitation accepted. Sign in to open your workspace.' },
          });
        }}
      >
        <FormField
          control={form.control}
          name="name"
          rules={{ required: 'Enter your full name' }}
          render={(field) => (
            <Input {...field} autoComplete="name" label="Full name" placeholder="Enter your full name" required />
          )}
        />
        <FormField
          control={form.control}
          name="password"
          rules={newPasswordRules}
          render={(field) => (
            <PasswordInput
              {...field}
              showIcon
              clearable
              autoComplete="new-password"
              label={authText.password}
              placeholder="Create a password"
              required
              showStrength
              helperText={authText.shortPassword}
            />
          )}
        />
        <FormField
          control={form.control}
          name="repeat"
          rules={repeatRules}
          render={(field) => (
            <PasswordInput
              {...field}
              showIcon
              clearable
              autoComplete="new-password"
              label={authText.repeatPassword}
              placeholder="Re-enter your password"
              required
            />
          )}
        />
        <FormActions submitLabel="Activate & continue" fullWidth />
      </Form>
    </AuthPage>
  );
}
