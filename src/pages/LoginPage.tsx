import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { AuthLayout, SubmitButton, AuthError, AuthSuccess, useFormState, Field, emailRule, passwordRule } from '@/components/auth/AuthShared';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [successMessage, setSuccessMessage] = useState(
    (location.state as { email?: string; message?: string } | null)?.message ?? ''
  );
  const passedEmail = (location.state as { email?: string; message?: string } | null)?.email ?? '';
  const { values, errors, loading, authError, setValue, validate, onSubmit } = useFormState({
    email: passedEmail,
    password: '',
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate({ email: emailRule, password: (v) => (!v ? 'Password is required' : '') })) return;
    setSuccessMessage('');
    onSubmit(async () => {
      const { error, data } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) throw new Error(error.message);
      if (data.session) navigate('/dashboard', { replace: true });
    });
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue to your career workspace.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthError message={authError} />
        <AuthSuccess message={successMessage} />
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
            placeholder="Your password"
            autoComplete="current-password"
          />
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-electric-600 dark:text-electric-400 hover:underline">
            Forgot password?
          </Link>
        </div>
        <SubmitButton loading={loading} label="Sign in" />
      </form>
      <p className="mt-6 text-sm text-center text-slate-500 dark:text-slate-400">
        New to CareerLens?{' '}
        <Link to="/register" className="font-semibold text-electric-600 dark:text-electric-400 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
