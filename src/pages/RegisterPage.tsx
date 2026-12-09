import { useNavigate, Link } from 'react-router-dom';
import type { FormEvent } from 'react';
import { AuthLayout, SubmitButton, AuthError, AuthSuccess, useFormState, Field, emailRule, passwordRule } from '@/components/auth/AuthShared';
import { supabase } from '@/lib/supabase';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { values, errors, loading, authError, authSuccess, setValue, validate, onSubmit, setAuthSuccess } = useFormState({
    fullName: '',
    email: '',
    password: '',
    confirm: '',
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !validate({
        fullName: (v) => (!v.trim() ? 'Full name is required' : ''),
        email: emailRule,
        password: passwordRule,
        confirm: (v) => (v !== values.password ? 'Passwords do not match' : ''),
      })
    )
      return;
    onSubmit(async () => {
      const { error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: { data: { full_name: values.fullName } },
      });
      if (error) {
        if (error.code === 'user_already_exists' || error.message.includes('already registered')) {
          throw new Error('An account with this email already exists. Sign in instead, or use a different email.');
        }
        throw new Error(error.message);
      }
      setAuthSuccess('Account created successfully! Redirecting you to sign in...');
      setTimeout(() => {
        navigate('/login', {
          state: { email: values.email, message: 'Account created successfully. Sign in to continue.' },
        });
      }, 1500);
    });
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start making smarter career decisions today.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthError message={authError} />
        <Field label="Full name" error={errors.fullName}>
          <input
            type="text"
            className="input"
            value={values.fullName}
            onChange={(e) => setValue('fullName', e.target.value)}
            placeholder="Jane Doe"
            autoComplete="name"
          />
        </Field>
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
        <Field label="Password" error={errors.password}>
          <input
            type="password"
            className="input"
            value={values.password}
            onChange={(e) => setValue('password', e.target.value)}
            placeholder="At least 8 characters"
            autoComplete="new-password"
          />
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          <input
            type="password"
            className="input"
            value={values.confirm}
            onChange={(e) => setValue('confirm', e.target.value)}
            placeholder="Repeat your password"
            autoComplete="new-password"
          />
        </Field>
        <SubmitButton loading={loading} label="Create account" />
      </form>
      <p className="mt-6 text-sm text-center text-slate-500 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-electric-600 dark:text-electric-400 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
