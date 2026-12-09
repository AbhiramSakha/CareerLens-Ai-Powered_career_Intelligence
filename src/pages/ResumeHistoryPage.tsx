import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  FileText,
  Trash2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Target,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Resume, ResumeAnalysis } from '@/types';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';

export default function ResumeHistoryPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const viewId = params.get('view');

  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase
      .from('resumes')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setResumes((data ?? []) as Resume[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!viewId) {
      setAnalysis(null);
      return;
    }
    setAnalysisLoading(true);
    setAnalysisError('');
    supabase
      .from('resume_analyses')
      .select('*')
      .eq('resume_id', viewId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data, error: err }) => {
        if (err) setAnalysisError(err.message);
        else setAnalysis(data as ResumeAnalysis | null);
        setAnalysisLoading(false);
      });
  }, [viewId]);

  const deleteResume = async (id: string) => {
    const { error: err } = await supabase.from('resumes').delete().eq('id', id);
    setConfirmDelete(null);
    if (err) {
      setError(err.message);
      return;
    }
    if (viewId === id) navigate('/resume/history');
    load();
  };

  if (viewId) {
    return (
      <div className="max-w-4xl mx-auto">
        <PageHeader
          title="Analysis result"
          description="AI-generated evaluation of your resume."
          action={
            <button className="btn-secondary" onClick={() => navigate('/resume/history')}>
              Back to history
            </button>
          }
        />
        {analysisLoading ? (
          <LoadingState label="Loading analysis..." />
        ) : analysisError ? (
          <ErrorState message={analysisError} />
        ) : !analysis ? (
          <EmptyState
            icon={<FileText className="h-6 w-6 text-electric-600" />}
            title="No analysis yet"
            description="This resume hasn't been analyzed yet. Run the AI evaluation from the upload flow or retry here soon."
          />
        ) : (
          <AnalysisView analysis={analysis} />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader
        title="Resume history"
        description="Every resume you've uploaded, with its latest analysis."
        action={
          <button className="btn-primary" onClick={() => navigate('/resume')}>
            Upload new resume
          </button>
        }
      />
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6 text-electric-600" />}
          title="No resumes yet"
          description="Upload your first resume to get an AI evaluation, skill extraction, and match insights."
          action={
            <button className="btn-primary" onClick={() => navigate('/resume')}>
              Upload resume
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {resumes.map((r) => (
            <div key={r.id} className="card p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-electric-50 dark:bg-electric-500/10 flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5 text-electric-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{r.file_name}</p>
                <p className="text-xs text-slate-400">
                  {new Date(r.created_at).toLocaleDateString()} ·{' '}
                  {r.parsed?.skills?.length ? `${r.parsed.skills.length} skills extracted` : 'not parsed'}
                </p>
              </div>
              <button
                className="p-2 text-slate-400 hover:text-electric-600 transition"
                onClick={() => navigate(`/resume/history?view=${r.id}`)}
                aria-label="View analysis"
              >
                <Eye className="h-4.5 w-4.5 h-5 w-5" />
              </button>
              {confirmDelete === r.id ? (
                <div className="flex items-center gap-2">
                  <button className="btn-danger text-xs px-3 py-1.5" onClick={() => deleteResume(r.id)}>
                    Confirm
                  </button>
                  <button className="btn-secondary text-xs px-3 py-1.5" onClick={() => setConfirmDelete(null)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  className="p-2 text-slate-400 hover:text-red-600 transition"
                  onClick={() => setConfirmDelete(r.id)}
                  aria-label="Delete resume"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function AnalysisView({ analysis }: { analysis: ResumeAnalysis }) {
  return (
    <div className="space-y-5 animate-slide-up">
      {/* Score */}
      <div className="card p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-200 dark:text-navy-800" />
            <circle
              cx="50" cy="50" r="42" fill="none" strokeWidth="10" strokeLinecap="round"
              className="text-electric-600 transition-all duration-1000"
              stroke="currentColor"
              strokeDasharray={`${(analysis.overall_score / 100) * 264} 264`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-2xl font-bold text-slate-900 dark:text-white">{analysis.overall_score}</span>
            <span className="text-[10px] text-slate-400 uppercase tracking-wide">AI score</span>
          </div>
        </div>
        <div className="flex-1 text-center sm:text-left">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Resume overview</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">{analysis.overview || 'No overview provided.'}</p>
        </div>
      </div>

      {/* Section scores */}
      {Object.keys(analysis.section_scores).length > 0 && (
        <Section icon={<Target className="h-4 w-4 text-electric-600" />} title="Section breakdown">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {Object.entries(analysis.section_scores).map(([k, v]) => (
              <div key={k}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="capitalize text-slate-500 dark:text-slate-400">{k}</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{v}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-navy-800">
                  <div className="h-1.5 rounded-full bg-electric-600 transition-all duration-700" style={{ width: `${v}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Extracted info */}
      <div className="grid md:grid-cols-2 gap-5">
        <Section icon={<FileText className="h-4 w-4 text-electric-600" />} title="Extracted skills">
          <div className="flex flex-wrap gap-1.5">
            {analysis.extracted_skills.length === 0 ? (
              <p className="text-sm text-slate-400">No skills detected.</p>
            ) : (
              analysis.extracted_skills.map((s) => (
                <span key={s} className="badge bg-electric-50 dark:bg-electric-500/10 text-electric-700 dark:text-electric-300">
                  {s}
                </span>
              ))
            )}
          </div>
        </Section>
        <Section icon={<FileText className="h-4 w-4 text-electric-600" />} title="Education">
          {analysis.education_details.length === 0 ? (
            <p className="text-sm text-slate-400">No education entries detected.</p>
          ) : (
            <ul className="space-y-2">
              {analysis.education_details.map((e, i) => (
                <li key={i} className="text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-medium text-slate-800 dark:text-slate-100">{e.degree}</span>
                  {e.institution ? ` — ${e.institution}` : ''} {e.year ? `(${e.year})` : ''}
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section icon={<FileText className="h-4 w-4 text-electric-600" />} title="Experience summary">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{analysis.experience_summary || 'No experience summary.'}</p>
        </Section>
        <Section icon={<FileText className="h-4 w-4 text-electric-600" />} title="Project analysis">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{analysis.project_analysis || 'No project analysis.'}</p>
        </Section>
      </div>

      {/* AI feedback */}
      <div className="grid md:grid-cols-2 gap-5">
        <Section icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} title="Strengths">
          <BulletList items={analysis.strengths} empty="No strengths identified." color="emerald" />
        </Section>
        <Section icon={<AlertTriangle className="h-4 w-4 text-amber-600" />} title="Areas for improvement">
          <BulletList items={analysis.improvements} empty="No improvements identified." color="amber" />
        </Section>
        <Section icon={<Target className="h-4 w-4 text-electric-600" />} title="Missing keywords">
          <div className="flex flex-wrap gap-1.5">
            {analysis.missing_keywords.length === 0 ? (
              <p className="text-sm text-slate-400">None identified.</p>
            ) : (
              analysis.missing_keywords.map((k) => (
                <span key={k} className="badge bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300">
                  {k}
                </span>
              ))
            )}
          </div>
        </Section>
        <Section icon={<Lightbulb className="h-4 w-4 text-electric-600" />} title="Suggested improvements">
          <BulletList items={analysis.suggestions} empty="No suggestions." color="electric" />
        </Section>
      </div>

      <Section icon={<CheckCircle2 className="h-4 w-4 text-electric-600" />} title="Overall evaluation">
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{analysis.overall_evaluation}</p>
        <p className="mt-4 text-xs text-slate-400">
          AI-generated guidance based on your resume content. It reflects alignment with general
          best practices, not a guarantee of hiring outcomes.
        </p>
      </Section>
    </div>
  );
}

function BulletList({ items, empty, color }: { items: string[]; empty: string; color: string }) {
  if (items.length === 0) return <p className="text-sm text-slate-400">{empty}</p>;
  const dot: Record<string, string> = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    electric: 'bg-electric-600',
  };
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5 text-sm text-slate-600 dark:text-slate-300">
          <span className={`h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 ${dot[color] ?? dot.electric}`} />
          {item}
        </li>
      ))}
    </ul>
  );
}
