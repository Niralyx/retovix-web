import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Form, FormField } from '@/components/form';
import { Button } from '@/components/ui/button';
import { Checkbox, Dropdown, EmailInput, Input, PasswordInput, PhoneInput, phoneRule } from '@/components/ui/fields';
import { ROUTES } from '@/config/routes';
import { INDIAN_STATES, INDUSTRY_OPTIONS } from '../data/options';
import { OrganizationAuthLayout } from '../components/OrganizationAuthLayout';
import { organizationService } from '../services/organization.service';
import { pendingSignup } from '../store/pending-signup';
import { emailRules, newPasswordRules } from '../utils/rules';
import { selectedPlan } from '../utils/selected-plan';

interface SignupFormValues {
  name: string;
  email: string;
  password: string;
  industry: string | null;
  phone: string;
  state: string | null;
  terms: boolean;
}

export function OrganizationSignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [existing] = useState(pendingSignup.get);
  const { plan, billing } = selectedPlan(params, existing ?? undefined);
  const form = useForm<SignupFormValues>({
    defaultValues: {
      name: existing?.name ?? '',
      email: existing?.email ?? '',
      password: '',
      industry: existing?.industry ?? null,
      phone: existing?.phone ?? '+91',
      state: existing?.state ?? 'Tamil Nadu',
      terms: false,
    },
  });

  const submit = async (values: SignupFormValues) => {
    const { password, terms, ...rest } = values;
    const signup = {
      ...rest, name: rest.name.trim(), email: rest.email.trim().toLowerCase(),
      industry: rest.industry ?? '', state: rest.state ?? '', plan, billing,
    };
    const sent = await organizationService.signUp({ ...signup, password, terms });
    pendingSignup.set({ ...signup, verificationId: sent.verificationId, resendAt: Date.now() + sent.resendAfterSeconds * 1000 });
    await navigate(ROUTES.verifyEmail);
  };

  return (
    <OrganizationAuthLayout planCode={plan} billing={billing}>
      <div className="text-center">
        <h2 className="text-lg font-bold text-foreground">
          {plan === 'free' ? 'Get started with the Free plan.' : 'Get started with your 15-day free trial.'}
        </h2>
        <p className="mt-0.5 text-xs text-muted">No credit card needed.</p>
      </div>

      <Form form={form} onSubmit={submit} className="mt-4 gap-3">
        <FormField
          control={form.control}
          name="name"
          rules={{ required: 'Enter your name' }}
          render={(field) => (
            <Input {...field} label="Full name" hideLabel placeholder="Name" autoComplete="name" required />
          )}
        />

        <FormField
          control={form.control}
          name="email"
          rules={emailRules}
          render={(field) => (
            <EmailInput {...field} showIcon clearable label="Email" hideLabel placeholder="you@company.com" required />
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
              label="Password"
              hideLabel
              placeholder="Password"
              autoComplete="new-password"
              required
            />
          )}
        />

        <FormField
          control={form.control}
          name="industry"
          rules={{ required: 'Select your industry' }}
          render={(field) => (
            <Dropdown
              {...field}
              label="Industry"
              hideLabel
              options={INDUSTRY_OPTIONS}
              placeholder="Select your industry"
              required
            />
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          rules={{ required: 'Enter a valid mobile number', validate: phoneRule('Enter a valid mobile number') }}
          render={(field) => (
            <PhoneInput
              {...field}
              label="Mobile number"
              hideLabel
              placeholder="Mobile"
              defaultCountry="IN"
              clearable
              required
            />
          )}
        />

        <FormField
          control={form.control}
          name="state"
          rules={{ required: 'Select your state or union territory' }}
          render={(field) => (
            <Dropdown
              {...field}
              label="State / Union Territory"
              hideLabel
              options={INDIAN_STATES}
              placeholder="Select state"
              searchable
              required
            />
          )}
        />

        <FormField
          control={form.control}
          name="terms"
          rules={{ validate: (v) => v || 'Accept the Terms of Service and Privacy Policy' }}
          render={(field) => (
            <Checkbox {...field} label="I agree to the Terms of Service and Privacy Policy." required />
          )}
        />

        <Button type="submit" fullWidth isLoading={form.formState.isSubmitting} className="mt-1 font-semibold tracking-wide uppercase">
          Sign up for free
        </Button>
      </Form>

      <p className="mt-3 text-center text-xs text-muted">
        Already have an account?{' '}
        <Link to={ROUTES.login} className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </OrganizationAuthLayout>
  );
}
