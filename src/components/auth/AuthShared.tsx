import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ScanLine, Loader2 } from 'lucide-react';

export function AuthLayout({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex">
      <div className="hidden lg:flex lg:w-1/2 bg-navy-950 relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_20%,#0b74f5_0%,transparent_50%),radial-gradient(circle_at_70%_80%,#2563eb_0%,transparent_50%)]" />
        <Link to="/" className="relative flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-electric-600 flex items-center justify-center">
            <ScanLine className="h-5 w-5 text-white" />
          </div>
          <span className="font-display text-xl font-bold text-white">CareerLens</span>
        </Link>
        <div className="relative">
          <h2 className="font-display text-3xl font-bold text-white leading-tight max-w-md">
            Understand Your Skills. Discover Your Potential. Build Your Career.
          </h2>
          <p className="mt-4 text-slate-300 max-w-md">
            AI-powered resume analysis, job matching, skill gap insights, and interview
            preparation in one workspace.
          </p>
        </div>
        <p className="relative text-xs text-slate-400">
          Your data is private and only visible to you.
        </p>
      </div>
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="h-9 w-9 rounded-xl bg-electric-600 flex items-center justify-center">
              <ScanLine className="h-5 w-5 text-white" />
            </div>
            <Link to="/" className="font-display text-xl font-bold text-slate-900 dark:text-white">
              CareerLens
            </Link>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 mb-6">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function SubmitButton({ loading, label }: { loading: boolean; label: string }) {
  return (
    <button type="submit" disabled={loading} className="btn-primary w-full">
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {label}
    </button>
  );
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
      {message}
    </div>
  );
}

export function AuthSuccess({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
      {message}
    </div>
  );
}

export function useFormState(initial: Record<string, string>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const setValue = (key: string, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };

  const validate = (rules: Record<string, (v: string) => string>) => {
    const next: Record<string, string> = {};
    for (const [key, rule] of Object.entries(rules)) {
      const msg = rule(values[key] ?? '');
      if (msg) next[key] = msg;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (fn: () => Promise<void>) => {
    setLoading(true);
    setAuthError('');
    setAuthSuccess('');
    try {
      await fn();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return { values, errors, loading, authError, authSuccess, setValue, validate, onSubmit, setAuthError, setAuthSuccess };
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

export const emailRule = (v: string) =>
  !v ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Enter a valid email' : '';

export const passwordRule = (v: string) =>
  !v ? 'Password is required' : v.length < 8 ? 'Password must be at least 8 characters' : '';
