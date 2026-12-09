import { Link } from 'react-router-dom';
import type { FormEvent } from 'react';
import { AuthLayout, SubmitButton, AuthError, AuthSuccess, useFormState, Field, emailRule } from '@/components/auth/AuthShared';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const { values, errors, loading, authError, authSuccess, setValue, validate, onSubmit } =
    useFormState({ email: '' });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate({ email: emailRule })) return;
    onSubmit(async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw new Error(error.message);
    });
  };

  return (
    <AuthLayout title="Reset your password" subtitle="We'll send you a link to set a new password.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthError message={authError} />
        <AuthSuccess message={authSuccess} />
        {authSuccess ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Check your inbox and follow the link to set a new password. The link opens the reset
              page.
            </p>
            <Link to="/login" className="btn-secondary w-full">
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <Field label="Email" error={errors.email}>
              <input
                type="email"
                className="input"
                value={values.email}
                onChange={(e) => setValue('email', e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>
            <SubmitButton loading={loading} label="Send reset link" />
            <p className="text-sm text-center text-slate-500 dark:text-slate-400">
              Remembered it?{' '}
              <Link to="/login" className="font-semibold text-electric-600 dark:text-electric-400 hover:underline">
                Sign in
              </Link>
            </p>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
