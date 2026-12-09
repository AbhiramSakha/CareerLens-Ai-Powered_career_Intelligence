import { useState, type FormEvent } from 'react';
import { User, GraduationCap, Loader2, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { EducationEntry } from '@/types';

const EXPERIENCE_LEVELS = ['student', 'entry', 'junior', 'mid', 'senior'];

export default function ProfilePage() {
  const { profile, user, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [headline, setHeadline] = useState(profile?.headline ?? '');
  const [experienceLevel, setExperienceLevel] = useState(profile?.experience_level ?? 'entry');
  const [skills, setSkills] = useState((profile?.skills ?? []).join(', '));
  const [careerInterests, setCareerInterests] = useState((profile?.career_interests ?? []).join(', '));
  const [preferredRoles, setPreferredRoles] = useState((profile?.preferred_roles ?? []).join(', '));
  const [preferredLocations, setPreferredLocations] = useState((profile?.preferred_locations ?? []).join(', '));
  const [education, setEducation] = useState<EducationEntry[]>(profile?.education ?? []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    setSaving(true);
    setError('');
    setSaved(false);
    const { error: err } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        headline: headline.trim(),
        experience_level: experienceLevel,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        career_interests: careerInterests.split(',').map((s) => s.trim()).filter(Boolean),
        preferred_roles: preferredRoles.split(',').map((s) => s.trim()).filter(Boolean),
        preferred_locations: preferredLocations.split(',').map((s) => s.trim()).filter(Boolean),
        education: education.filter((e2) => e2.degree.trim()),
      })
      .eq('user_id', profile?.user_id);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    await refreshProfile();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (!profile) return null;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8 flex items-center gap-4">
        <div className="h-16 w-16 rounded-2xl bg-electric-600 text-white font-display text-xl font-bold flex items-center justify-center">
          {(fullName || 'U').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{fullName || 'Your profile'}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{profile.headline || 'Add a headline below'}</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            <Check className="h-4 w-4" /> Profile saved
          </div>
        )}

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <User className="h-4 w-4 text-electric-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">Personal info</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full name *</label>
              <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label className="label">Headline</label>
              <input className="input" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Aspiring frontend engineer" />
            </div>
            <div>
              <label className="label">Experience level</label>
              <select className="input" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
                {EXPERIENCE_LEVELS.map((l) => (
                  <option key={l} value={l} className="capitalize">{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Email (sign-in account)</label>
              <input className="input opacity-60" value={user?.email ?? ''} disabled readOnly placeholder="Managed in Settings" />
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="h-4 w-4 text-electric-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">Education</h2>
          </div>
          <div className="space-y-3">
            {education.map((ed, i) => (
              <div key={i} className="grid sm:grid-cols-3 gap-3">
                <input
                  className="input"
                  placeholder="Degree"
                  value={ed.degree}
                  onChange={(e) => setEducation(education.map((x, j) => (j === i ? { ...x, degree: e.target.value } : x)))}
                />
                <input
                  className="input"
                  placeholder="Institution"
                  value={ed.institution}
                  onChange={(e) => setEducation(education.map((x, j) => (j === i ? { ...x, institution: e.target.value } : x)))}
                />
                <div className="flex gap-2">
                  <input
                    className="input"
                    placeholder="Year"
                    value={ed.year}
                    onChange={(e) => setEducation(education.map((x, j) => (j === i ? { ...x, year: e.target.value } : x)))}
                  />
                  <button
                    type="button"
                    className="btn-secondary px-3"
                    onClick={() => setEducation(education.filter((_, j) => j !== i))}
                    aria-label="Remove education entry"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary text-sm" onClick={() => setEducation([...education, { degree: '', institution: '', year: '' }])}>
              Add education
            </button>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="font-semibold text-slate-900 dark:text-white">Career preferences</h2>
          <div>
            <label className="label">Skills (comma-separated)</label>
            <textarea className="input min-h-[70px]" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, TypeScript, SQL" />
          </div>
          <div>
            <label className="label">Career interests (comma-separated)</label>
            <input className="input" value={careerInterests} onChange={(e) => setCareerInterests(e.target.value)} placeholder="Web development, Machine learning" />
          </div>
          <div>
            <label className="label">Preferred job roles (comma-separated)</label>
            <input className="input" value={preferredRoles} onChange={(e) => setPreferredRoles(e.target.value)} placeholder="Frontend Engineer, Full-stack Developer" />
          </div>
          <div>
            <label className="label">Preferred locations (comma-separated)</label>
            <input className="input" value={preferredLocations} onChange={(e) => setPreferredLocations(e.target.value)} placeholder="Remote, Berlin" />
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save profile
        </button>
      </form>
    </div>
  );
}
