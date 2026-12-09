import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Target,
  TrendingUp,
  Briefcase,
  MessagesSquare,
  CalendarClock,
  Upload,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { statusLabel, statusColor } from '@/utils/constants';
import type { JobApplication, JobMatch, ResumeAnalysis, Resume, RoadmapItem } from '@/types';
import { LoadingState, ErrorState } from '@/components/common/States';

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [analyses, setAnalyses] = useState<ResumeAnalysis[]>([]);
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [resRes, anaRes, matchRes, appRes, roadRes] = await Promise.all([
        supabase.from('resumes').select('id, file_name, created_at').order('created_at', { ascending: false }),
        supabase.from('resume_analyses').select('overall_score, resume_id, created_at').order('created_at', { ascending: false }),
        supabase.from('job_matches').select('overall_score, job_id, created_at').order('created_at', { ascending: false }),
        supabase.from('job_applications').select('*').order('created_at', { ascending: false }),
        supabase.from('learning_roadmaps').select('status, progress, skill_name'),
      ]);
      const firstErr = resRes.error ?? anaRes.error ?? matchRes.error ?? appRes.error ?? roadRes.error;
      if (firstErr) setError(firstErr.message);
      setResumes((resRes.data ?? []) as Resume[]);
      setAnalyses((anaRes.data ?? []) as ResumeAnalysis[]);
      setMatches((matchRes.data ?? []) as JobMatch[]);
      setApps((appRes.data ?? []) as JobApplication[]);
      setRoadmap((roadRes.data ?? []) as RoadmapItem[]);
      setLoading(false);
    })();
  }, []);

  const latestAnalysis = analyses.find((a) => resumes.some((r) => r.id === a.resume_id)) ?? null;
  const bestMatch = matches.length ? Math.max(...matches.map((m) => m.overall_score)) : null;
  const avgMatch = matches.length
    ? Math.round(matches.reduce((s, m) => s + m.overall_score, 0) / matches.length)
    : null;
  const upcomingInterviews = apps
    .filter((a) => a.interview_date && new Date(a.interview_date) >= new Date(new Date().toDateString()))
    .sort((a, b) => (a.interview_date ?? '').localeCompare(b.interview_date ?? ''));
  const openGaps = roadmap.filter((r) => r.status !== 'completed').length;

  const firstName = (profile?.full_name || user?.email || 'there').split(' ')[0];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;

  const isNewUser = resumes.length === 0;

  return (
    <div className="max-w-6xl mx-auto">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isNewUser
              ? 'Start by uploading your resume — everything else builds on it.'
              : "Here's where your career search stands today."}
          </p>
        </div>
        <Link to="/resume" className="btn-primary shrink-0">
          <Upload className="h-4 w-4" /> Upload resume
        </Link>
      </div>

      {isNewUser ? (
        <div className="card p-10 text-center">
          <div className="h-14 w-14 rounded-2xl bg-electric-50 dark:bg-electric-500/10 flex items-center justify-center mx-auto">
            <Sparkles className="h-7 w-7 text-electric-600" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-4">
            Let's get started
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto">
            CareerLens builds every insight from your resume. Upload it once to unlock analysis,
            job matching, skill gaps, and interview prep.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
            <Link to="/resume" className="btn-primary">
              Upload your resume
            </Link>
            <Link to="/job-matching" className="btn-secondary">
              Add a job description
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Overview cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <SummaryCard icon={FileText} label="Resume score" value={latestAnalysis ? latestAnalysis.overall_score : '—'} sub="latest analysis" to="/resume/history" />
            <SummaryCard icon={Target} label="Best job match" value={bestMatch !== null ? `${bestMatch}%` : '—'} sub={avgMatch !== null ? `avg ${avgMatch}%` : 'no matches yet'} to="/job-matching" />
            <SummaryCard icon={Briefcase} label="Applications" value={apps.length} sub={`${apps.filter((a) => a.status === 'interview').length} in interview`} to="/applications" />
            <SummaryCard icon={TrendingUp} label="Skills to learn" value={openGaps} sub="on your roadmap" to="/roadmap" />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Application pipeline */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-900 dark:text-white">Application pipeline</h3>
                <Link to="/applications" className="text-xs font-semibold text-electric-600 dark:text-electric-400 hover:underline flex items-center gap-1">
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {apps.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">
                  No applications tracked yet.{' '}
                  <Link to="/applications" className="text-electric-600 hover:underline">Add your first one</Link>.
                </p>
              ) : (
                <>
                  <div className="space-y-3">
                    {apps.slice(0, 5).map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                            {a.role} at {a.company}
                          </p>
                          <p className="text-xs text-slate-400">{statusLabel(a.status)}</p>
                        </div>
                        <span className={`badge ${statusColor(a.status)} shrink-0`}>{statusLabel(a.status)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6">
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart
                        data={['interested', 'applied', 'assessment', 'interview', 'offer'].map((s) => ({
                          name: statusLabel(s),
                          count: apps.filter((a) => a.status === s).length,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-navy-800" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0b74f5" radius={[6, 6, 0, 0]} name="Applications" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </div>

            {/* Upcoming + gaps */}
            <div className="space-y-6">
              <div className="card p-6">
                <div className="flex items-center gap-2 mb-4">
                  <CalendarClock className="h-4 w-4 text-electric-600" />
                  <h3 className="font-semibold text-slate-900 dark:text-white">Upcoming interviews</h3>
                </div>
                {upcomingInterviews.length === 0 ? (
                  <p className="text-sm text-slate-400">Nothing scheduled. Interview dates you set on applications appear here.</p>
                ) : (
                  <ul className="space-y-3">
                    {upcomingInterviews.slice(0, 4).map((a) => (
                      <li key={a.id} className="flex justify-between gap-2 text-sm">
                        <span className="text-slate-700 dark:text-slate-200 truncate">{a.role} · {a.company}</span>
                        <span className="text-slate-400 shrink-0">{new Date(a.interview_date!).toLocaleDateString()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="card p-6">
                <div className="flex items-center gap-2 mb-4">
                  <MessagesSquare className="h-4 w-4 text-electric-600" />
                  <h3 className="font-semibold text-slate-900 dark:text-white">Skill gaps</h3>
                </div>
                {openGaps === 0 ? (
                  <p className="text-sm text-slate-400">No roadmap items yet. Run a job match to find your gaps.</p>
                ) : (
                  <>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
                      {openGaps} skill{openGaps > 1 ? 's' : ''} in progress on your roadmap.
                    </p>
                    <ul className="space-y-2">
                      {roadmap.filter((r) => r.status !== 'completed').slice(0, 4).map((r) => (
                        <li key={r.skill_name}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-600 dark:text-slate-300">{r.skill_name}</span>
                            <span className="text-slate-400">{r.progress}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-navy-800">
                            <div className="h-1.5 rounded-full bg-electric-600" style={{ width: `${r.progress}%` }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  sub,
  to,
}: {
  icon: typeof FileText;
  label: string;
  value: string | number;
  sub: string;
  to: string;
}) {
  return (
    <Link to={to} className="card p-5 hover:shadow-lg transition-shadow">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-electric-600" />
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      </div>
      <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
    </Link>
  );
}
