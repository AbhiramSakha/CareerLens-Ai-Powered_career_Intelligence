import { useEffect, useState, type FormEvent } from 'react';
import { Target, Plus, Loader2, Sparkles, CheckCircle2, AlertTriangle, Trash2, Info } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { callAi } from '@/services/ai';
import { computeMatch, BREAKDOWN_LABELS, type MatchBreakdown } from '@/utils/matching';
import type { JobDescription, Resume, JobMatch, UserSkill } from '@/types';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';

interface MatchOutput {
  matched_skills: string[];
  missing_skills: string[];
  partial_skills: string[];
  relevant_sections: Record<string, string>;
  recommendations: string[];
}

export default function JobMatchingPage() {
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [resumeId, setResumeId] = useState('');
  const [jobId, setJobId] = useState('');
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [result, setResult] = useState<{ match: JobMatch; breakdown: MatchBreakdown; output: MatchOutput } | null>(null);
  const [history, setHistory] = useState<JobMatch[]>([]);

  const load = async () => {
    setLoading(true);
    const [jobsRes, resumesRes, skillsRes, matchRes] = await Promise.all([
      supabase.from('job_descriptions').select('*').order('created_at', { ascending: false }),
      supabase.from('resumes').select('*').order('created_at', { ascending: false }),
      supabase.from('user_skills').select('*'),
      supabase.from('job_matches').select('*').order('created_at', { ascending: false }).limit(10),
    ]);
    if (jobsRes.error) setError(jobsRes.error.message);
    setJobs((jobsRes.data ?? []) as JobDescription[]);
    setResumes((resumesRes.data ?? []) as Resume[]);
    setUserSkills((skillsRes.data ?? []) as UserSkill[]);
    setHistory((matchRes.data ?? []) as JobMatch[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const saveJob = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setFormError('Job title and description are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    const { error: err } = await supabase.from('job_descriptions').insert({
      title: title.trim(),
      company: company.trim(),
      location: location.trim(),
      target_role: targetRole.trim(),
      description: description.trim(),
      requirements: requirements.split('\n').map((r) => r.trim()).filter(Boolean),
    });
    setSaving(false);
    if (err) {
      setFormError(err.message);
      return;
    }
    setTitle(''); setCompany(''); setLocation(''); setTargetRole(''); setDescription(''); setRequirements('');
    setShowForm(false);
    load();
  };

  const deleteJob = async (id: string) => {
    await supabase.from('job_descriptions').delete().eq('id', id);
    load();
  };

  const runMatch = async () => {
    if (!resumeId || !jobId) {
      setMatchError('Select both a resume and a job description.');
      return;
    }
    setMatching(true);
    setMatchError('');
    setResult(null);

    const resume = resumes.find((r) => r.id === resumeId);
    const job = jobs.find((j) => j.id === jobId);
    if (!resume || !job) {
      setMatchError('Could not find the selected resume or job.');
      setMatching(false);
      return;
    }

    // Rule-based lexical scoring runs locally (deterministic, transparent)
    const local = computeMatch({
      jobDescription: job.description,
      jobRequirements: job.requirements ?? [],
      resumeText: resume.raw_text,
      parsedSkills: resume.parsed?.skills ?? [],
      userSkills,
      parsedEducation: resume.parsed?.education ?? [],
      parsedExperience: resume.parsed?.experience ?? [],
      parsedProjects: resume.parsed?.projects ?? [],
      educationMentioned: /degree|b\.?tech|bachelor|master|m\.?sc|phd|university|college/i.test(job.description),
    });

    // AI classifies matched/missing/partial skills and writes recommendations
    try {
      const output = await callAi<MatchOutput>(
        'analyze_match',
        `JOB DESCRIPTION:\n${job.description}\n\nREQUIREMENTS: ${(job.requirements ?? []).join('; ')}\n\nRESUME:\n${resume.raw_text.slice(0, 15000)}`
      );

      const overall = local.breakdown.semantic;
      const { data: savedMatch, error: saveErr } = await supabase
        .from('job_matches')
        .insert({
          resume_id: resumeId,
          job_id: jobId,
          overall_score: overall,
          score_breakdown: local.breakdown as unknown as Record<string, number>,
          matched_skills: output.matched_skills ?? local.matched.slice(0, 30),
          missing_skills: output.missing_skills ?? local.missing.slice(0, 30),
          partial_skills: output.partial_skills ?? local.partial.slice(0, 30),
          recommendations: output.recommendations ?? [],
        })
        .select()
        .single();
      if (saveErr) throw new Error(saveErr.message);
      setResult({ match: savedMatch as JobMatch, breakdown: local.breakdown, output });
      load();
    } catch (e) {
      setMatchError(
        e instanceof Error
          ? `${e.message} The deterministic score below was still calculated and shown.`
          : 'Matching failed.'
      );
      // Still show the deterministic result so the user keeps their input/work
      setResult({
        match: {
          id: '', user_id: '', resume_id: resumeId, job_id: jobId,
          overall_score: local.breakdown.semantic,
          score_breakdown: local.breakdown as unknown as Record<string, number>,
          matched_skills: local.matched.slice(0, 30),
          missing_skills: local.missing.slice(0, 30),
          partial_skills: local.partial.slice(0, 30),
          recommendations: [],
          created_at: new Date().toISOString(),
        },
        breakdown: local.breakdown,
        output: {
          matched_skills: local.matched.slice(0, 30),
          missing_skills: local.missing.slice(0, 30),
          partial_skills: local.partial.slice(0, 30),
          relevant_sections: {},
          recommendations: [],
        },
      });
    } finally {
      setMatching(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title="Job matching"
        description="Compare a saved resume against a job description with a transparent, explainable score."
        action={
          <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>
            <Plus className="h-4 w-4" /> Add job description
          </button>
        }
      />

      <div className="flex items-start gap-2 rounded-xl bg-electric-50 dark:bg-electric-500/10 border border-electric-100 dark:border-electric-500/20 px-4 py-3 text-sm text-electric-800 dark:text-electric-200 mb-6">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        Match scores measure how well a resume aligns with a job description. They are not a
        probability of getting hired.
      </div>

      {showForm && (
        <form onSubmit={saveJob} className="card p-6 mb-6 space-y-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">New job description</h3>
          {formError && (
            <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Job title *</label>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Frontend Engineer" />
            </div>
            <div>
              <label className="label">Company</label>
              <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="TechCo" />
            </div>
            <div>
              <label className="label">Location</label>
              <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Remote / New York" />
            </div>
            <div>
              <label className="label">Target role</label>
              <input className="input" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Frontend Engineer" />
            </div>
          </div>
          <div>
            <label className="label">Job description *</label>
            <textarea className="input min-h-[140px]" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Paste the full job description here..." />
          </div>
          <div>
            <label className="label">Requirements (one per line)</label>
            <textarea className="input min-h-[80px]" value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder={'React\nTypeScript\n3+ years experience'} />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save job
            </button>
            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {/* Match runner */}
      <div className="card p-6 mb-6">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Run a match</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Resume</label>
            <select className="input" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
              <option value="">Select a resume...</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>{r.file_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Job description</label>
            <select className="input" value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">Select a job...</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.title}{j.company ? ` — ${j.company}` : ''}</option>
              ))}
            </select>
          </div>
        </div>
        {matchError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            {matchError}
          </div>
        )}
        <button className="btn-primary mt-4 w-full sm:w-auto" disabled={matching || !resumeId || !jobId} onClick={runMatch}>
          {matching ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Analyzing match...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> Analyze match
            </>
          )}
        </button>
      </div>

      {/* Result */}
      {result && (
        <div className="card p-6 mb-6 animate-slide-up">
          <div className="flex flex-col sm:flex-row items-center gap-6 mb-6">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-200 dark:text-navy-800" />
                <circle
                  cx="50" cy="50" r="42" fill="none" strokeWidth="10" strokeLinecap="round"
                  className="text-electric-600" stroke="currentColor"
                  strokeDasharray={`${(result.match.overall_score / 100) * 264} 264`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">{result.match.overall_score}%</span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wide">alignment</span>
              </div>
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Score breakdown</h3>
              <p className="text-xs text-slate-400 mt-1">
                Calculated with deterministic lexical scoring, classified by AI.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
            {(Object.keys(result.breakdown) as (keyof MatchBreakdown)[])
              .filter((k) => k !== 'semantic')
              .map((k) => (
                <div key={k}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500 dark:text-slate-400">{BREAKDOWN_LABELS[k]}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{result.breakdown[k]}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-navy-800">
                    <div className="h-1.5 rounded-full bg-electric-600 transition-all duration-700" style={{ width: `${result.breakdown[k]}%` }} />
                  </div>
                </div>
              ))}
          </div>
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <SkillColumn title="Matching skills" items={result.match.matched_skills} tone="emerald" />
            <SkillColumn title="Partially matching" items={result.match.partial_skills} tone="amber" />
            <SkillColumn title="Missing skills" items={result.match.missing_skills} tone="red" />
          </div>
          {result.output.recommendations.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Recommendations to improve this match</h4>
              <ul className="space-y-2">
                {result.output.recommendations.map((r, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <span className="h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 bg-electric-600" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Saved jobs */}
      <div className="mb-6">
        <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Saved job descriptions</h3>
        {jobs.length === 0 ? (
          <EmptyState
            icon={<Target className="h-6 w-6 text-electric-600" />}
            title="No job descriptions yet"
            description="Add a job description you're interested in, then match it against your resume."
            action={
              <button className="btn-primary" onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4" /> Add job description
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {jobs.map((j) => (
              <div key={j.id} className="card p-5 flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-electric-50 dark:bg-electric-500/10 flex items-center justify-center shrink-0">
                  <Target className="h-5 w-5 text-electric-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {j.title}{j.company ? ` — ${j.company}` : ''}
                  </p>
                  <p className="text-xs text-slate-400">
                    {j.location || 'No location'} · added {new Date(j.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  className="p-2 text-slate-400 hover:text-red-600 transition"
                  onClick={() => deleteJob(j.id)}
                  aria-label="Delete job"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent matches */}
      {history.length > 0 && (
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Recent matches</h3>
          <div className="space-y-3">
            {history.slice(0, 5).map((m) => (
              <div key={m.id} className="card p-4 flex items-center gap-4">
                <CheckCircle2 className="h-5 w-5 text-electric-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    {jobs.find((j) => j.id === m.job_id)?.title ?? 'Job'} ·{' '}
                    {resumes.find((r) => r.id === m.resume_id)?.file_name ?? 'Resume'}
                  </p>
                  <p className="text-xs text-slate-400">{new Date(m.created_at).toLocaleString()}</p>
                </div>
                <span className="font-display text-lg font-bold text-electric-600">{m.overall_score}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SkillColumn({ title, items, tone }: { title: string; items: string[]; tone: 'emerald' | 'amber' | 'red' }) {
  const tones = {
    emerald: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    amber: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300',
    red: 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300',
  };
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">{title}</h4>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">None</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.slice(0, 15).map((s, i) => (
            <span key={`${s}-${i}`} className={`badge ${tones[tone]}`}>{s}</span>
          ))}
          {items.length > 15 && <span className="badge bg-slate-100 dark:bg-navy-800 text-slate-500">+{items.length - 15} more</span>}
        </div>
      )}
    </div>
  );
}
