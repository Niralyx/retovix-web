import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, FormActions, FormField } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Checkbox, Input, PasswordInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';
import { AuthPage, TextLink } from '@/features/auth/components/AuthPage';
import { authText, newPasswordRules, repeatRules } from '@/features/auth/utils/auth-rules';
import { useOpenOrganization } from '@/features/organization/hooks/useOpenOrganization';
import { TermsLabel } from '@/features/organization/components/TermsLabel';
import { ApiError } from '@/services/api-error';
import { staffService, type InvitationInfo } from '../services/staff.service';

/** From the emailed link, also while someone is signed in on this device. */
export function AcceptInvitePage() {
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('token') ?? '');
  const invitation = useQuery({ queryKey: ['invitation', token], queryFn: ({ signal }) => staffService.invitation(token, signal), enabled: Boolean(token), retry: false, staleTime: Infinity });

  // The secret stays out of the history and of screenshots.
  const inAddress = params.has('token');
  useEffect(() => {
    if (inAddress) setParams({}, { replace: true });
  }, [inAddress, setParams]);

  const invalid = !token || (invitation.error instanceof ApiError && invitation.error.status === 400);
  if (invalid) {
    return (
      <AuthPage
        title="This invitation does not work"
        description="It was already used, was withdrawn or is older than 7 days. Open the link in the email again, or ask your shop for a new invitation."
        footer={<TextLink to={ROUTES.login}>Back to sign in</TextLink>}
      />
    );
  }
  return (
    <AsyncView data={invitation.data} isLoading={invitation.isLoading} error={invitation.error} onRetry={() => void invitation.refetch()}>
      {(data) => <AcceptForm token={token} invitation={data} />}
    </AsyncView>
  );
}

function AcceptForm({ token, invitation: { businessName, email, roleName, invitedBy, hasAccount } }: { token: string; invitation: InvitationInfo }) {
  const navigate = useNavigate();
  const { signedInAs } = useAuth();
  const open = useOpenOrganization();
  const form = useForm({ defaultValues: { name: '', password: '', repeat: '', terms: false } });
  return (
    <AuthPage
      title={`Join ${businessName}`}
      description={<>{invitedBy} invites you as <strong>{roleName}</strong>. You sign in with {email}.</>}
      {...(hasAccount && { footer: <TextLink to={ROUTES.forgotPassword}>Forgot password?</TextLink> })}
    >
      <Form
        form={form}
        className="gap-3"
        onSubmit={async ({ name, password, terms }) => {
          const { accessToken, user, tenantId } = await staffService.accept(hasAccount ? { token, password } : { token, password, name: name.trim(), terms });
          signedInAs(accessToken, user);
          toast.success(`Welcome to ${businessName}.`);
          // The invitation is used up now, so a failure here must not lead back to this form.
          await open({ tenantId, dashboardUrl: null }).catch(() => navigate(ROUTES.organizations, { replace: true }));
        }}
      >
        {!hasAccount && (
          <FormField
            control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter your name' }}
            render={(field) => <Input {...field} autoComplete="name" label="Full name" placeholder="Enter your full name" maxLength={100} required />}
          />
        )}
        <FormField
          control={form.control} name="password" rules={hasAccount ? { required: authText.enterPassword } : newPasswordRules}
          render={(field) => (
            <PasswordInput
              {...field} label={authText.password} required
              {...(hasAccount ? { autoComplete: 'current-password', helperText: 'Of the account that you already have.' } : { autoComplete: 'new-password', showStrength: true, helperText: authText.shortPassword })}
            />
          )}
        />
        {!hasAccount && (
          <>
            <FormField control={form.control} name="repeat" rules={repeatRules} render={(field) => <PasswordInput {...field} autoComplete="new-password" label={authText.repeatPassword} required />} />
            <FormField
              control={form.control} name="terms" rules={{ validate: (value) => value || 'Accept the Terms of Service and Privacy Policy' }}
              render={(field) => <Checkbox {...field} label={<TermsLabel />} required />}
            />
          </>
        )}
        <FormActions submitLabel="Join" fullWidth />
      </Form>
    </AuthPage>
  );
}
