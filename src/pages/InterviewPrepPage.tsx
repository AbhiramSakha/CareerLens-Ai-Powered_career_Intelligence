import { useState, type FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessagesSquare, Loader2, Sparkles, AlertTriangle, Info } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { callAi } from '@/services/ai';
import { INTERVIEW_CATEGORIES } from '@/utils/constants';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';
import type { InterviewSession, InterviewQuestion } from '@/types';

interface QuestionOutput {
  questions: { question: string; type: string; hint: string }[];
}

export default function InterviewPrepPage() {
  const navigate = useNavigate();
  const [targetRole, setTargetRole] = useState('');
  const [category, setCategory] = useState<string>('Python');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('interview_sessions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    if (err) setError(err.message);
    setSessions((data ?? []) as InterviewSession[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const generate = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetRole.trim()) {
      setFormError('Target role is required.');
      return;
    }
    setGenerating(true);
    setGenError('');
    setFormError('');
    try {
      const output = await callAi<QuestionOutput>(
        'generate_questions',
        `Target role: ${targetRole.trim()}. Interview category: ${category}. Difficulty: ${difficulty}.`
      );
      const questions: InterviewQuestion[] = output.questions ?? [];
      if (questions.length === 0) throw new Error('The AI returned no questions. Please try again.');

      const { data: saved, error: err } = await supabase
        .from('interview_sessions')
        .insert({
          target_role: targetRole.trim(),
          category,
          difficulty,
          questions,
          status: 'in_progress',
        })
        .select()
        .single();
      if (err) throw new Error(err.message);
      navigate(`/interview/${saved.id}`);
    } catch (e2) {
      setGenError(e2 instanceof Error ? e2.message : 'Question generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title="Interview preparation"
        description="Practice with AI-generated questions and get structured feedback on your answers."
        action={
          <Link to="/interview/history" className="btn-secondary">
            View history
          </Link>
        }
      />

      <div className="flex items-start gap-2 rounded-xl bg-electric-50 dark:bg-electric-500/10 border border-electric-100 dark:border-electric-500/20 px-4 py-3 text-sm text-electric-800 dark:text-electric-200 mb-6">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        AI feedback reflects general best practices, not an objective measure of your employability.
      </div>

      <form onSubmit={generate} className="card p-6 mb-8 space-y-4">
        <h3 className="font-semibold text-slate-900 dark:text-white">Start a practice session</h3>
        {genError && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            {genError}
          </div>
        )}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Target role *</label>
            <input
              className="input"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Frontend Engineer"
            />
            {formError && <p className="mt-1 text-xs text-red-600">{formError}</p>}
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {INTERVIEW_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Difficulty</label>
            <select className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary" disabled={generating}>
          {generating ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Generating questions...</>
          ) : (
            <><Sparkles className="h-4 w-4" /> Generate questions</>
          )}
        </button>
      </form>

      <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Recent sessions</h3>
      {sessions.length === 0 ? (
        <EmptyState
          icon={<MessagesSquare className="h-6 w-6 text-electric-600" />}
          title="No practice sessions yet"
          description="Generate your first set of interview questions above to get started."
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => navigate(`/interview/${s.id}`)}
              className="card p-5 w-full text-left flex items-center gap-4 hover:shadow-lg transition-shadow"
            >
              <div className="h-10 w-10 rounded-xl bg-electric-50 dark:bg-electric-500/10 flex items-center justify-center shrink-0">
                <MessagesSquare className="h-5 w-5 text-electric-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {s.target_role} · {s.category}
                </p>
                <p className="text-xs text-slate-400 capitalize">
                  {s.difficulty} · {s.questions.length} questions · {new Date(s.created_at).toLocaleDateString()}
                </p>
              </div>
              <span className={`badge capitalize ${s.status === 'completed' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'}`}>
                {s.status.replace('_', ' ')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
