'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { AuthHeading, AuthLink, AuthLinks, AuthNextLink, FormAlert, GuestGuard } from '@/components/auth/auth-helpers';
import { FormField, PasswordField } from '@/components/auth/form-field';
import { useRegister, useResendVerification, useVerifyEmail } from '@/hooks/auth/use-auth';
import { goAfterAuth } from '@/lib/post-auth-redirect';
import { isVerificationRequired } from '@/types/auth';

interface FieldErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  otp?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s()-]+$/;
const OTP_RE = /^\d{6}$/;
const RESEND_COOLDOWN_SECONDS = 60;

// Mirrors backend passwordSchema: 8-128 chars, upper, lower, number.
function passwordError(pw: string): string | undefined {
  if (pw.length < 8) return 'Password must be at least 8 characters';
  if (pw.length > 128) return 'Password must be at most 128 characters';
  if (!/[A-Z]/.test(pw)) return 'Password must include an uppercase letter';
  if (!/[a-z]/.test(pw)) return 'Password must include a lowercase letter';
  if (!/[0-9]/.test(pw)) return 'Password must include a number';
  return undefined;
}

export default function RegisterPage() {
  const router = useRouter();
  const registerMutation = useRegister();
  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();

  const [step, setStep] = useState<'form' | 'verify'>('form');
  const [pendingEmail, setPendingEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [resent, setResent] = useState(false);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const submittingRef = useRef(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setInterval(() => setResendIn((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!form.firstName.trim()) errors.firstName = 'First name is required';
    if (!form.lastName.trim()) errors.lastName = 'Last name is required';
    if (!form.email.trim()) errors.email = 'Email is required';
    else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address';
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim()))
      errors.phone = 'Enter a valid phone number';
    const pwError = passwordError(form.password);
    if (pwError) errors.password = pwError;
    if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    return errors;
  }

  async function submitRegistration() {
    if (submittingRef.current || registerMutation.isPending) return;
    submittingRef.current = true;
    try {
      const errors = validate();
      setFieldErrors(errors);
      if (Object.keys(errors).length > 0) return;

      const result = await registerMutation.mutateAsync({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      if (isVerificationRequired(result)) {
        setPendingEmail(result.email);
        setOtp('');
        setResent(false);
        setResendIn(RESEND_COOLDOWN_SECONDS);
        setStep('verify');
      } else {
        goAfterAuth(router);
      }
    } catch {
      // API error rendered via FormAlert below
    } finally {
      submittingRef.current = false;
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submitRegistration();
  }

  // Fallback: some browsers/extensions can swallow form submit events —
  // the button click handler guarantees the registration attempt fires.
  function onCreateClick(e: MouseEvent<HTMLButtonElement>) {
    if (submittingRef.current || registerMutation.isPending) return;
    e.preventDefault();
    void submitRegistration();
  }

  async function onVerify(e: FormEvent) {
    e.preventDefault();
    if (!OTP_RE.test(otp)) {
      setFieldErrors({ otp: 'Enter the 6-digit code from your email' });
      return;
    }
    setFieldErrors({});
    try {
      await verifyMutation.mutateAsync({ email: pendingEmail, otp });
      goAfterAuth(router);
    } catch {
      // API error rendered via FormAlert below
    }
  }

  async function onResend() {
    if (resendIn > 0 || resendMutation.isPending) return;
    try {
      await resendMutation.mutateAsync(pendingEmail);
      setResent(true);
      setResendIn(RESEND_COOLDOWN_SECONDS);
      setOtp('');
    } catch {
      // error shown via FormAlert
    }
  }

  if (step === 'verify') {
    return (
      <GuestGuard>
        <AuthHeading
          title="Check your email"
          subtitle={`We sent a 6-digit verification code to ${pendingEmail}. Enter it below to activate your account.`}
        />

        <FormAlert error={verifyMutation.error || resendMutation.error} className="mb-5" />
        {resent ? (
          <p className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            A new code has been sent to your email.
          </p>
        ) : null}

        <form onSubmit={onVerify} noValidate className="flex flex-col gap-5">
          <FormField
            label="Verification code"
            name="otp"
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            error={fieldErrors.otp}
            placeholder="123456"
            inputMode="numeric"
            autoComplete="one-time-code"
          />

          <button
            type="submit"
            disabled={verifyMutation.isPending || otp.length !== 6}
            className="flex h-11 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {verifyMutation.isPending ? 'Verifying…' : 'Verify & create account'}
          </button>

          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep('form');
                setOtp('');
                setFieldErrors({});
              }}
              className="font-medium text-primary hover:text-primary-hover"
            >
              ← Back to registration
            </button>
            <button
              type="button"
              onClick={onResend}
              disabled={resendIn > 0 || resendMutation.isPending}
              className="font-medium text-primary hover:text-primary-hover disabled:cursor-not-allowed disabled:text-ink-subtle"
            >
              {resendMutation.isPending
                ? 'Sending…'
                : resendIn > 0
                  ? `Resend code in ${resendIn}s`
                  : 'Resend code'}
            </button>
          </div>
        </form>

        <AuthLinks>
          Already have an account? <AuthNextLink href="/login">Sign in</AuthNextLink>
        </AuthLinks>
      </GuestGuard>
    );
  }

  return (
    <GuestGuard>
      <AuthHeading title="Create your account" subtitle="Start learning with SkillBee today." />

      <FormAlert error={registerMutation.error} className="mb-5" />

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField
            label="First name"
            name="firstName"
            autoComplete="given-name"
            required
            value={form.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            error={fieldErrors.firstName}
          />
          <FormField
            label="Last name"
            name="lastName"
            autoComplete="family-name"
            required
            value={form.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            error={fieldErrors.lastName}
          />
        </div>

        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          error={fieldErrors.email}
          placeholder="you@example.com"
        />

        <FormField
          label="Phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          value={form.phone}
          onChange={(e) => set('phone', e.target.value)}
          error={fieldErrors.phone}
          hint="Optional"
        />

        <PasswordField
          label="Password"
          name="password"
          required
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          error={fieldErrors.password}
          hint="At least 8 characters with upper, lower case and a number"
          autoComplete="new-password"
        />
        <PasswordField
          label="Confirm password"
          name="confirmPassword"
          required
          value={form.confirmPassword}
          onChange={(e) => set('confirmPassword', e.target.value)}
          error={fieldErrors.confirmPassword}
          autoComplete="new-password"
        />

        <button
          type="submit"
          onClick={onCreateClick}
          disabled={registerMutation.isPending}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {registerMutation.isPending ? 'Sending code…' : 'Create account'}
        </button>
      </form>

      <AuthLinks>
        Already have an account? <AuthNextLink href="/login">Sign in</AuthNextLink>
      </AuthLinks>
    </GuestGuard>
  );
}
