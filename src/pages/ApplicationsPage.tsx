import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  CalendarClock,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { APPLICATION_STATUSES, statusLabel, statusColor } from '@/utils/constants';
import type { JobApplication, ApplicationStatus } from '@/types';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';

interface FormData {
  company: string;
  role: string;
  status: ApplicationStatus;
  location: string;
  salary_range: string;
  job_url: string;
  applied_date: string;
  interview_date: string;
  follow_up_date: string;
  notes: string;
}

const EMPTY_FORM: FormData = {
  company: '',
  role: '',
  status: 'interested',
  location: '',
  salary_range: '',
  job_url: '',
  applied_date: '',
  interview_date: '',
  follow_up_date: '',
  notes: '',
};

export default function ApplicationsPage() {
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<JobApplication | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase
      .from('job_applications')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    setApps((data ?? []) as JobApplication[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return apps.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          a.company.toLowerCase().includes(q) ||
          a.role.toLowerCase().includes(q) ||
          a.location.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [apps, search, statusFilter]);

  const summary = useMemo(() => {
    const byStatus = new Map<string, number>();
    for (const a of apps) byStatus.set(a.status, (byStatus.get(a.status) ?? 0) + 1);
    const upcoming = apps
      .filter((a) => a.interview_date && new Date(a.interview_date) >= new Date(new Date().toDateString()))
      .sort((a, b) => (a.interview_date ?? '').localeCompare(b.interview_date ?? ''));
    const followUps = apps
      .filter((a) => a.follow_up_date && a.status !== 'rejected' && a.status !== 'withdrawn' && new Date(a.follow_up_date) <= new Date(Date.now() + 7 * 86400000))
      .sort((a, b) => (a.follow_up_date ?? '').localeCompare(b.follow_up_date ?? ''));
    return { byStatus, upcoming, followUps };
  }, [apps]);

  const openForm = (app?: JobApplication) => {
    setEditing(app ?? null);
    setFormError('');
    setForm(
      app
        ? {
            company: app.company,
            role: app.role,
            status: app.status,
            location: app.location,
            salary_range: app.salary_range,
            job_url: app.job_url,
            applied_date: app.applied_date ?? '',
            interview_date: app.interview_date ?? '',
            follow_up_date: app.follow_up_date ?? '',
            notes: app.notes,
          }
        : EMPTY_FORM
    );
    setShowForm(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      setFormError('Company and role are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      status: form.status,
      location: form.location.trim(),
      salary_range: form.salary_range.trim(),
      job_url: form.job_url.trim(),
      applied_date: form.applied_date || null,
      interview_date: form.interview_date || null,
      follow_up_date: form.follow_up_date || null,
      notes: form.notes.trim(),
    };
    const { error: err } = editing
      ? await supabase.from('job_applications').update(payload).eq('id', editing.id)
      : await supabase.from('job_applications').insert(payload);
    setSaving(false);
    if (err) {
      setFormError(err.message);
      return;
    }
    setShowForm(false);
    load();
  };

  const deleteApp = async (id: string) => {
    await supabase.from('job_applications').delete().eq('id', id);
    setConfirmDelete(null);
    load();
  };

  const changeStatus = async (app: JobApplication, status: ApplicationStatus) => {
    await supabase.from('job_applications').update({ status }).eq('id', app.id);
    load();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader
        title="Application tracker"
        description="Every application, interview, and follow-up in one pipeline."
        action={
          <button className="btn-primary" onClick={() => openForm()}>
            <Plus className="h-4 w-4" /> Add application
          </button>
        }
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total applications', value: apps.length },
          { label: 'In interview stage', value: (summary.byStatus.get('interview') ?? 0) + (summary.byStatus.get('assessment') ?? 0) },
          { label: 'Offers', value: summary.byStatus.get('offer') ?? 0 },
          { label: 'Upcoming interviews', value: summary.upcoming.length },
        ].map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Reminders */}
      {(summary.upcoming.length > 0 || summary.followUps.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {summary.upcoming.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-electric-600" /> Upcoming interviews
              </h3>
              <ul className="space-y-2">
                {summary.upcoming.slice(0, 4).map((a) => (
                  <li key={a.id} className="flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-200">{a.role} at {a.company}</span>
                    <span className="text-slate-400">{a.interview_date && new Date(a.interview_date).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {summary.followUps.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-amber-500" /> Follow-ups this week
              </h3>
              <ul className="space-y-2">
                {summary.followUps.slice(0, 4).map((a) => (
                  <li key={a.id} className="flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-200">{a.role} at {a.company}</span>
                    <span className="text-slate-400">{a.follow_up_date && new Date(a.follow_up_date).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search company, role, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input sm:w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50" onClick={() => setShowForm(false)}>
          <div className="card p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit application' : 'New application'}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-1 text-slate-400 hover:text-slate-600" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={submit} className="space-y-4">
              {formError && (
                <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Company *</label>
                  <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="TechCo" />
                </div>
                <div>
                  <label className="label">Role *</label>
                  <input className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Frontend Engineer" />
                </div>
                <div>
                  <label className="label">Status</label>
                  <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}>
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Location</label>
                  <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Remote" />
                </div>
                <div>
                  <label className="label">Salary range</label>
                  <input className="input" value={form.salary_range} onChange={(e) => setForm({ ...form, salary_range: e.target.value })} placeholder="$80k – $110k" />
                </div>
                <div>
                  <label className="label">Job URL</label>
                  <input className="input" type="url" value={form.job_url} onChange={(e) => setForm({ ...form, job_url: e.target.value })} placeholder="https://..." />
                </div>
                <div>
                  <label className="label">Applied date</label>
                  <input className="input" type="date" value={form.applied_date} onChange={(e) => setForm({ ...form, applied_date: e.target.value })} />
                </div>
                <div>
                  <label className="label">Interview date</label>
                  <input className="input" type="date" value={form.interview_date} onChange={(e) => setForm({ ...form, interview_date: e.target.value })} />
                </div>
                <div>
                  <label className="label">Follow-up date</label>
                  <input className="input" type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input min-h-[80px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Recruiter contact, referral info, interview impressions..." />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? 'Save changes' : 'Add application'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6 text-electric-600" />}
          title={apps.length === 0 ? 'No applications yet' : 'No matches for this filter'}
          description={
            apps.length === 0
              ? 'Track every role you apply to: statuses, interview dates, follow-ups, and notes.'
              : 'Try a different search or status filter.'
          }
          action={
            apps.length === 0 ? (
              <button className="btn-primary" onClick={() => openForm()}>
                <Plus className="h-4 w-4" /> Add your first application
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {a.role} at {a.company}
                    </p>
                    <span className={`badge ${statusColor(a.status)}`}>{statusLabel(a.status)}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {[a.location, a.salary_range, a.applied_date && `applied ${new Date(a.applied_date).toLocaleDateString()}`, a.interview_date && `interview ${new Date(a.interview_date).toLocaleDateString()}`, a.follow_up_date && `follow up ${new Date(a.follow_up_date).toLocaleDateString()}`]
                      .filter(Boolean)
                      .join(' · ') || 'no dates set'}
                  </p>
                  {a.notes && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">{a.notes}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    className="input text-xs py-1.5 px-2 w-36"
                    value={a.status}
                    onChange={(e) => changeStatus(a, e.target.value as ApplicationStatus)}
                    aria-label="Change status"
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                  <button className="p-2 text-slate-400 hover:text-electric-600 transition" onClick={() => openForm(a)} aria-label="Edit">
                    <Pencil className="h-4 w-4" />
                  </button>
                  {confirmDelete === a.id ? (
                    <>
                      <button className="btn-danger text-xs px-3 py-1.5" onClick={() => deleteApp(a.id)}>Confirm</button>
                      <button className="btn-secondary text-xs px-3 py-1.5" onClick={() => setConfirmDelete(null)}>Cancel</button>
                    </>
                  ) : (
                    <button className="p-2 text-slate-400 hover:text-red-600 transition" onClick={() => setConfirmDelete(a.id)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
