import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout, SubmitButton, AuthError, useFormState, Field, passwordRule } from '@/components/auth/AuthShared';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const { values, errors, loading, authError, setValue, validate, onSubmit } = useFormState({
    password: '',
    confirm: '',
  });

  useEffect(() => {
    // Supabase recovery links arrive as a URL hash/verify event; wait for the session.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate({ password: passwordRule, confirm: (v) => (v !== values.password ? 'Passwords do not match' : '') }))
      return;
    onSubmit(async () => {
      const { error } = await supabase.auth.updateUser({ password: values.password });
      if (error) throw new Error(error.message);
      navigate('/dashboard');
    });
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password for your account.">
      {!ready ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Opening reset link... If nothing happens, request a new link from the{' '}
          <Link to="/forgot-password" className="text-electric-600 dark:text-electric-400 hover:underline">
            forgot password page
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthError message={authError} />
          <Field label="New password" error={errors.password}>
            <input
              type="password"
              className="input"
              value={values.password}
              onChange={(e) => setValue('password', e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
          </Field>
          <Field label="Confirm new password" error={errors.confirm}>
            <input
              type="password"
              className="input"
              value={values.confirm}
              onChange={(e) => setValue('confirm', e.target.value)}
              placeholder="Repeat your new password"
              autoComplete="new-password"
            />
          </Field>
          <SubmitButton loading={loading} label="Update password" />
        </form>
      )}
    </AuthLayout>
  );
}
