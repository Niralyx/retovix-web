import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { Form, FormField } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox, EmailInput, PasswordInput } from '@/components/ui/fields';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';
import { emailRules } from '../utils/rules';

/** Inside GuestRoute, which opens the right page after signing in. */
export function OrganizationLoginPage() {
  const { signIn } = useAuth();
  const state = useLocation().state as { message?: string } | null;
  const form = useForm({ defaultValues: { email: '', password: '', remember: false } });
  // Browsers put a saved login into the fields when the page opens. Here it is only offered once the person enters the form.
  const [entered, setEntered] = useState(false);
  const enter = () => setEntered(true);

  return (
    <AuthLayout>
      <h2 className="text-lg font-bold text-foreground">Sign in to your organization</h2>
      {state?.message && <Alert variant="success" className="mt-3">{state.message}</Alert>}
      <Form form={form} onSubmit={signIn} onFocusCapture={enter} onPointerDownCapture={enter} className="mt-4 gap-3">
        <FormField control={form.control} name="email" rules={emailRules}
          render={(field) => (
            <EmailInput {...field} holdAutofill={!entered} showIcon clearable label="Email" hideLabel placeholder="you@company.com" autoComplete="username" required />
          )} />
        <FormField control={form.control} name="password" rules={{ required: 'Enter your password' }}
          render={(field) => (
            <PasswordInput {...field} holdAutofill={!entered} showIcon label="Password" hideLabel placeholder="Password" autoComplete="current-password" required />
          )} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FormField control={form.control} name="remember" render={(field) => <Checkbox {...field} label="Keep me signed in" />} />
          <Link to={ROUTES.forgotPassword} className="text-xs font-medium text-primary hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" fullWidth isLoading={form.formState.isSubmitting} className="font-semibold tracking-wide uppercase">
          Sign in
        </Button>
      </Form>
      <p className="mt-4 text-center text-xs text-muted">
        New to Retovix POS?{' '}
        <Link to={ROUTES.signup} className="font-medium text-primary hover:underline">Start your free trial</Link>
      </p>
    </AuthLayout>
  );
}
