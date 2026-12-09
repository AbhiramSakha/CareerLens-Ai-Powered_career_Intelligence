import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import type { JobDescription, JobMatch, UserSkill } from '@/types';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';

const CATEGORY_COLORS: Record<string, string> = {
  language: '#0b74f5',
  framework: '#0a41c3',
  database: '#14b8a6',
  cloud: '#f59e0b',
  data: '#8ecdff',
  devops: '#ef4444',
  soft: '#10b981',
  other: '#94a3b8',
};

export default function SkillGapPage() {
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newCategory, setNewCategory] = useState('other');

  const load = async () => {
    setLoading(true);
    const [skillsRes, jobsRes, matchRes] = await Promise.all([
      supabase.from('user_skills').select('*').order('name'),
      supabase.from('job_descriptions').select('*').order('created_at', { ascending: false }),
      supabase.from('job_matches').select('*').order('created_at', { ascending: false }).limit(20),
    ]);
    if (skillsRes.error) setError(skillsRes.error.message);
    setSkills((skillsRes.data ?? []) as UserSkill[]);
    setJobs((jobsRes.data ?? []) as JobDescription[]);
    setMatches((matchRes.data ?? []) as JobMatch[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const addSkill = async () => {
    if (!newSkill.trim()) return;
    const { error: err } = await supabase.from('user_skills').insert({
      name: newSkill.trim(),
      category: newCategory,
      source: 'manual',
    });
    if (!err) {
      setNewSkill('');
      load();
    }
  };

  const deleteSkill = async (id: string) => {
    await supabase.from('user_skills').delete().eq('id', id);
    load();
  };

  // Aggregate missing skills from recent matches → skill gaps
  const gapSkills = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of matches) {
      for (const s of m.missing_skills ?? []) {
        const key = s.trim();
        if (!key) continue;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const owned = new Set(skills.map((s) => s.name.toLowerCase()));
    return [...counts.entries()]
      .filter(([name]) => !owned.has(name.toLowerCase()))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([name, count]) => ({ name, count }));
  }, [matches, skills]);

  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of skills) counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    return [...counts.entries()].map(([name, value]) => ({ name, value }));
  }, [skills]);

  const coverageData = useMemo(() => {
    if (matches.length === 0) return [];
    const latest = matches[0];
    const matched = latest.matched_skills?.length ?? 0;
    const partial = latest.partial_skills?.length ?? 0;
    const missing = latest.missing_skills?.length ?? 0;
    const total = Math.max(1, matched + partial + missing);
    return [
      { name: 'Matched', value: Math.round((matched / total) * 100) },
      { name: 'Partial', value: Math.round((partial / total) * 100) },
      { name: 'Missing', value: Math.round((missing / total) * 100) },
    ];
  }, [matches]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title="Skill gap analysis"
        description="Your skill inventory compared against what your target jobs actually ask for."
        action={
          <Link to="/roadmap" className="btn-primary">
            View learning roadmap
          </Link>
        }
      />

      {/* Add skill */}
      <div className="card p-5 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            className="input flex-1"
            placeholder="Add a skill you have (e.g. React)"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addSkill()}
          />
          <select className="input sm:w-44" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
            {Object.keys(CATEGORY_COLORS).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button className="btn-primary" onClick={addSkill} disabled={!newSkill.trim()}>
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>

      {skills.length === 0 && gapSkills.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6 text-electric-600" />}
          title="No skills tracked yet"
          description="Upload a resume to auto-extract skills, or add them manually above. Run a job match to see your gaps."
        />
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Your skills */}
          <div className="card p-6">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">
              Your skills ({skills.length})
            </h3>
            {skills.length === 0 ? (
              <p className="text-sm text-slate-400">No skills yet. Add some above or upload a resume.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span
                    key={s.id}
                    className="badge bg-electric-50 dark:bg-electric-500/10 text-electric-700 dark:text-electric-300 group"
                  >
                    {s.name}
                    <span className="text-[10px] uppercase text-electric-400 ml-1">{s.category}</span>
                    {s.source === 'manual' && (
                      <button onClick={() => deleteSkill(s.id)} className="ml-1 text-slate-300 hover:text-red-500 transition" aria-label={`Remove ${s.name}`}>
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Gaps */}
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h3 className="font-semibold text-slate-900 dark:text-white">Identified gaps</h3>
            </div>
            {gapSkills.length === 0 ? (
              <p className="text-sm text-slate-400">
                Run a job match to identify missing skills. Gaps found in your matches appear here.
              </p>
            ) : (
              <div className="space-y-2">
                {gapSkills.map((g) => (
                  <div key={g.name} className="flex items-center gap-3">
                    <span className="text-sm text-slate-700 dark:text-slate-200 flex-1">{g.name}</span>
                    <span className="text-xs text-slate-400">
                      requested in {g.count} match{g.count > 1 ? 'es' : ''}
                    </span>
                    <Link
                      to="/roadmap"
                      className="text-xs font-semibold text-electric-600 dark:text-electric-400 hover:underline"
                    >
                      Add to roadmap
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Category breakdown */}
          <div className="card p-6">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Skill category breakdown</h3>
            {categoryData.length === 0 ? (
              <p className="text-sm text-slate-400">No data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? CATEGORY_COLORS.other} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Latest match coverage */}
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="h-4 w-4 text-electric-600" />
              <h3 className="font-semibold text-slate-900 dark:text-white">Latest match coverage</h3>
            </div>
            {coverageData.length === 0 ? (
              <p className="text-sm text-slate-400">Run a job match first.</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={coverageData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-navy-800" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0b74f5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
