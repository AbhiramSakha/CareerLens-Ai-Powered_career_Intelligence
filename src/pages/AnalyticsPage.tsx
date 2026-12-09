import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Target,
  Briefcase,
  CalendarClock,
  MessagesSquare,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { APPLICATION_STATUSES } from '@/utils/constants';
import type { JobApplication, JobMatch, ResumeAnalysis, RoadmapItem, InterviewAnswer } from '@/types';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';

const STATUS_CHART_COLORS: Record<string, string> = {
  interested: '#94a3b8',
  applied: '#0b74f5',
  assessment: '#f59e0b',
  interview: '#14b8a6',
  offer: '#10b981',
  rejected: '#ef4444',
  withdrawn: '#64748b',
};

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analyses, setAnalyses] = useState<ResumeAnalysis[]>([]);
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);
  const [resumeCount, setResumeCount] = useState(0);
  const [skillCount, setSkillCount] = useState(0);

  const load = async () => {
    setLoading(true);
    setError('');
    const [aRes, mRes, appRes, rRes, ansRes, resCountRes, skillRes] = await Promise.all([
      supabase.from('resume_analyses').select('overall_score, created_at'),
      supabase.from('job_matches').select('overall_score, created_at'),
      supabase.from('job_applications').select('*'),
      supabase.from('learning_roadmaps').select('status, progress'),
      supabase.from('interview_answers').select('feedback, created_at'),
      supabase.from('resumes').select('id', { count: 'exact', head: true }),
      supabase.from('user_skills').select('id', { count: 'exact', head: true }),
    ]);
    const firstErr = aRes.error ?? mRes.error ?? appRes.error ?? rRes.error ?? ansRes.error;
    if (firstErr) {
      setError(firstErr.message);
      setLoading(false);
      return;
    }
    setAnalyses((aRes.data ?? []) as ResumeAnalysis[]);
    setMatches((mRes.data ?? []) as JobMatch[]);
    setApps((appRes.data ?? []) as JobApplication[]);
    setRoadmap((rRes.data ?? []) as RoadmapItem[]);
    setAnswers((ansRes.data ?? []) as InterviewAnswer[]);
    setResumeCount(resCountRes.count ?? 0);
    setSkillCount(skillRes.count ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const statusData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of apps) counts.set(a.status, (counts.get(a.status) ?? 0) + 1);
    return APPLICATION_STATUSES.filter((s) => counts.get(s.value)).map((s) => ({
      name: s.label,
      value: counts.get(s.value) ?? 0,
      status: s.value,
    }));
  }, [apps]);

  const weeklyData = useMemo(() => {
    const weeks: { week: string; count: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const start = new Date();
      start.setDate(start.getDate() - start.getDay() - i * 7);
      weeks.push({ week: `W-${i}`, count: 0 });
    }
    for (const a of apps) {
      if (!a.applied_date) continue;
      const d = new Date(a.applied_date);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - d.getTime()) / (7 * 86400000));
      const weekIdx = 5 - diffDays;
      if (weekIdx >= 0 && weekIdx < 6) weeks[weekIdx].count += 1;
    }
    return weeks;
  }, [apps]);

  const interviewTrend = useMemo(() => {
    return answers
      .slice()
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((a, i) => ({
        name: `#${i + 1}`,
        score: a.feedback?.overall ?? 0,
      }));
  }, [answers]);

  const learningProgress = useMemo(() => {
    const notStarted = roadmap.filter((r) => r.status === 'not_started').length;
    const inProgress = roadmap.filter((r) => r.status === 'in_progress').length;
    const completed = roadmap.filter((r) => r.status === 'completed').length;
    return [
      { name: 'Not started', value: notStarted, color: '#94a3b8' },
      { name: 'In progress', value: inProgress, color: '#f59e0b' },
      { name: 'Completed', value: completed, color: '#10b981' },
    ].filter((d) => d.value > 0);
  }, [roadmap]);

  const avgMatch = matches.length
    ? Math.round(matches.reduce((s, m) => s + m.overall_score, 0) / matches.length)
    : null;
  const avgResumeScore = analyses.length
    ? Math.round(analyses.reduce((s, a) => s + a.overall_score, 0) / analyses.length)
    : null;
  const avgInterview = answers.length
    ? Math.round(answers.reduce((s, a) => s + (a.feedback?.overall ?? 0), 0) / answers.length)
    : null;
  const offers = apps.filter((a) => a.status === 'offer').length;
  const interviewsScheduled = apps.filter((a) => a.status === 'interview' || a.interview_date).length;

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const hasData = resumeCount + matches.length + apps.length + roadmap.length + answers.length > 0;

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader
        title="Career analytics"
        description="Real metrics from your activity across every module."
      />

      {!hasData ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6 text-electric-600" />}
          title="No data yet"
          description="Analytics appear here once you upload a resume, run a match, track applications, or practice interviews."
          action={
            <Link to="/resume" className="btn-primary">
              Upload a resume
            </Link>
          }
        />
      ) : (
        <>
          {/* Metric cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <MetricCard icon={FileText} label="Resumes analyzed" value={analyses.length} sub={avgResumeScore !== null ? `avg score ${avgResumeScore}` : 'no score yet'} to="/resume/history" />
            <MetricCard icon={Target} label="Avg match score" value={avgMatch !== null ? `${avgMatch}%` : '—'} sub={`${matches.length} matches run`} to="/job-matching" />
            <MetricCard icon={Briefcase} label="Applications" value={apps.length} sub={`${offers} offer${offers === 1 ? '' : 's'}`} to="/applications" />
            <MetricCard icon={MessagesSquare} label="Interview practice" value={answers.length} sub={avgInterview !== null ? `avg ${avgInterview}/100` : 'no answers yet'} to="/interview" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <MetricCard icon={TrendingUp} label="Skills identified" value={skillCount} sub="in your inventory" to="/skills" />
            <MetricCard icon={CalendarClock} label="Interviews scheduled" value={interviewsScheduled} sub="from applications" to="/applications" />
            <MetricCard icon={TrendingUp} label="Skills to improve" value={roadmap.filter((r) => r.status !== 'completed').length} sub="on your roadmap" to="/roadmap" />
            <MetricCard icon={BarChart3} label="Roadmap items done" value={roadmap.filter((r) => r.status === 'completed').length} sub={`of ${roadmap.length} total`} to="/roadmap" />
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card p-6">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Application status distribution</h3>
              {statusData.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">No applications tracked yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {statusData.map((d) => (
                        <Cell key={d.status} fill={STATUS_CHART_COLORS[d.status]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card p-6">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Weekly application activity</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-navy-800" />
                  <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0b74f5" radius={[6, 6, 0, 0]} name="Applications" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-6">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Learning progress</h3>
              {learningProgress.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">No roadmap items yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={learningProgress} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {learningProgress.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card p-6">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Interview performance trend</h3>
              {interviewTrend.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">No interview answers yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={interviewTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-navy-800" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#0b74f5" strokeWidth={2} dot name="Overall score" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({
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
    <Link to={to} className="card p-4 hover:shadow-lg transition-shadow">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-electric-600" />
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      </div>
      <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
    </Link>
  );
}
