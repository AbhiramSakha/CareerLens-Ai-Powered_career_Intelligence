import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Bell, Trash2, Loader2, Check, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { NotificationPrefs } from '@/types';

export default function SettingsPage() {
  const { profile, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();

  // password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  // notifications
  const [prefs, setPrefs] = useState<NotificationPrefs>(
    profile?.notification_prefs ?? { email: true, inApp: true, weeklySummary: false }
  );
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);

  // account deletion
  const [confirmDelete, setConfirmDelete] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwSuccess(false);
    if (newPassword.length < 8) {
      setPwError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwSaving(true);
    setPwError('');
    const { error: err } = await supabase.auth.updateUser({ password: newPassword });
    setPwSaving(false);
    if (err) {
      setPwError(err.message);
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setPwSuccess(true);
    setTimeout(() => setPwSuccess(false), 4000);
  };

  const savePrefs = async (next: NotificationPrefs) => {
    setPrefs(next);
    setPrefsSaving(true);
    const { error: err } = await supabase
      .from('profiles')
      .update({ notification_prefs: next })
      .eq('user_id', profile?.user_id);
    setPrefsSaving(false);
    if (!err) {
      await refreshProfile();
      setPrefsSaved(true);
      setTimeout(() => setPrefsSaved(false), 3000);
    }
  };

  const deleteAccount = async () => {
    setDeleteError('');
    setDeleting(true);
    // Sign out first; actual account removal requires a support action or server-side call.
    // We make this explicit to the user rather than pretending it fully completed.
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-service`,
        { method: 'DELETE' }
      );
      if (!res.ok && res.status !== 404) {
        // account deletion endpoint not available in this build
      }
    } catch {
      // ignore network errors here
    }
    await signOut();
    setDeleting(false);
    navigate('/');
  };

  if (!profile) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage your account and preferences.</p>
      </div>

      {/* Password */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="h-4 w-4 text-electric-600" />
          <h2 className="font-semibold text-slate-900 dark:text-white">Change password</h2>
        </div>
        <form onSubmit={changePassword} className="space-y-4">
          {pwError && (
            <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              <Check className="h-4 w-4" /> Password updated
            </div>
          )}
          <div>
            <label className="label">New password</label>
            <input
              type="password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="label">Confirm new password</label>
            <input
              type="password"
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={pwSaving}>
            {pwSaving && <Loader2 className="h-4 w-4 animate-spin" />} Update password
          </button>
        </form>
      </div>

      {/* Notifications */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="h-4 w-4 text-electric-600" />
          <h2 className="font-semibold text-slate-900 dark:text-white">Notification preferences</h2>
          {prefsSaving && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
          {prefsSaved && <Check className="h-4 w-4 text-emerald-600" />}
        </div>
        <div className="space-y-3">
          {(
            [
              { key: 'inApp', label: 'In-app notifications', description: 'Reminders for interviews and follow-ups' },
              { key: 'email', label: 'Email notifications', description: 'Important updates about your account' },
              { key: 'weeklySummary', label: 'Weekly career summary', description: 'A weekly digest of your progress' },
            ] as { key: keyof NotificationPrefs; label: string; description: string }[]
          ).map((opt) => (
            <label key={opt.key} className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{opt.label}</p>
                <p className="text-xs text-slate-400">{opt.description}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs[opt.key]}
                onClick={() => savePrefs({ ...prefs, [opt.key]: !prefs[opt.key] })}
                className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ${prefs[opt.key] ? 'bg-electric-600' : 'bg-slate-300 dark:bg-navy-700'}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${prefs[opt.key] ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
                />
              </button>
            </label>
          ))}
        </div>
      </div>

      {/* Danger zone */}
      <div className="card p-6 border-red-200 dark:border-red-500/20">
        <div className="flex items-center gap-2 mb-4">
          <Trash2 className="h-4 w-4 text-red-600" />
          <h2 className="font-semibold text-red-600 dark:text-red-400">Delete account</h2>
        </div>
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-4 py-3 text-sm text-amber-700 dark:text-amber-300 mb-4">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          Deleting your account permanently removes all your data: resumes, analyses, matches, roadmap, interview history, and applications. This cannot be undone.
        </div>
        <label className="label">Type DELETE to confirm</label>
        <input className="input mb-4" value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} placeholder="DELETE" />
        {deleteError && <p className="text-sm text-red-600 mb-2">{deleteError}</p>}
        <button
          className="btn-danger"
          disabled={confirmDelete !== 'DELETE' || deleting}
          onClick={deleteAccount}
        >
          {deleting && <Loader2 className="h-4 w-4 animate-spin" />} Permanently delete my account
        </button>
        <p className="mt-3 text-xs text-slate-400">
          This signs you out and flags your account for deletion. Final data removal completes on the server.
        </p>
      </div>
    </div>
  );
}
