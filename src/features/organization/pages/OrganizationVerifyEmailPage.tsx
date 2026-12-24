import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Form, FormField } from '@/components/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';
import { ApiError, getErrorMessage } from '@/services/api-error';
import { OrganizationAuthLayout } from '../components/OrganizationAuthLayout';
import { organizationService } from '../services/organization.service';
import { pendingSignup, type PendingSignup } from '../store/pending-signup';

export function OrganizationVerifyEmailPage() {
  const [signup] = useState(pendingSignup.get);
  return signup ? <VerifyEmail signup={signup} /> : <Navigate to={ROUTES.signup} replace />;
}

const secondsUntil = (time: number) => Math.max(0, Math.ceil((time - Date.now()) / 1000));

function VerifyEmail({ signup }: { signup: PendingSignup }) {
  const navigate = useNavigate();
  const { signedInAs } = useAuth();
  const [verificationId, setVerificationId] = useState(signup.verificationId);
  const [resendAt, setResendAt] = useState(signup.resendAt);
  const [wait, setWait] = useState(() => secondsUntil(signup.resendAt));
  const [isSending, setIsSending] = useState(false);
  const form = useForm({ defaultValues: { code: '' } });
  const { email, plan, billing } = signup;

  useEffect(() => {
    const timer = setInterval(() => {
      const left = secondsUntil(resendAt);
      setWait(left);
      if (left === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  const waitFor = (seconds: number, id = verificationId) => {
    const until = Date.now() + seconds * 1000;
    setResendAt(until);
    setWait(seconds);
    pendingSignup.set({ ...signup, verificationId: id, resendAt: until });
  };

  const submit = async ({ code }: { code: string }) => {
    const { accessToken, user } = await organizationService.verifyEmail(verificationId, code);
    pendingSignup.clear();
    signedInAs(accessToken, user);
    toast.success('Email verified. Now set up your business profile.');
    await navigate(`${ROUTES.setupBusiness}?plan=${plan}&billing=${billing}`, { replace: true });
  };

  const resend = async () => {
    setIsSending(true);
    try {
      const sent = await organizationService.resendCode(verificationId);
      setVerificationId(sent.verificationId);
      waitFor(sent.resendAfterSeconds, sent.verificationId);
      form.reset();
      toast.success(`A new code was sent to ${email}`);
    } catch (error) {
      if (error instanceof ApiError && error.retryAfterSeconds) waitFor(error.retryAfterSeconds);
      toast.error(getErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <OrganizationAuthLayout
      planCode={plan}
      billing={billing}
      belowCard={
        <p className="text-xs text-surface/80">
          Have a Retovix POS Account?{' '}
          <Link to={ROUTES.login} className="font-semibold text-primary uppercase hover:underline">Sign in</Link>
        </p>
      }
    >
      <div className="py-1">
        <h2 className="text-lg font-bold text-foreground">Verify your sign-up</h2>
        <p className="mt-1 text-xs text-muted">Enter the one-time password sent to your email address.</p>

        <div className="mt-4 flex items-center justify-between gap-3 text-sm">
          <span className="truncate font-medium text-foreground">{email}</span>
          <Link to={`${ROUTES.signup}?plan=${plan}&billing=${billing}`} className="shrink-0 font-medium text-foreground underline hover:text-primary">
            Change
          </Link>
        </div>

        <Form form={form} onSubmit={submit} className="mt-3 gap-3">
          <FormField
            control={form.control}
            name="code"
            rules={{ required: 'Enter the 6-digit OTP', pattern: { value: /^\d{6}$/, message: 'Enter the 6-digit code' } }}
            render={(field) => (
              <Input
                {...field}
                label="Verification code"
                hideLabel
                placeholder="Enter OTP"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                onChange={(e) => field.onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
              />
            )}
          />

          <div className="-mt-1">
            <Button
              variant="link"
              size="sm"
              disabled={wait > 0}
              isLoading={isSending}
              onClick={() => void resend()}
              className="h-auto p-0 text-xs font-medium text-muted underline disabled:bg-transparent disabled:no-underline"
            >
              {wait > 0 ? `Resend in ${wait}s` : 'Resend OTP'}
            </Button>
          </div>

          <Button type="submit" fullWidth isLoading={form.formState.isSubmitting} className="font-semibold tracking-wide uppercase">
            Verify
          </Button>
        </Form>
      </div>
    </OrganizationAuthLayout>
  );
}
