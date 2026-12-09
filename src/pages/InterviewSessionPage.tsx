import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, Sparkles, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { callAi } from '@/services/ai';
import type { InterviewSession, InterviewAnswer, InterviewFeedback } from '@/types';
import { LoadingState, ErrorState, PageHeader } from '@/components/common/States';

const CRITERIA: { key: keyof InterviewFeedback; label: string }[] = [
  { key: 'technical_correctness', label: 'Technical correctness' },
  { key: 'clarity', label: 'Clarity' },
  { key: 'relevance', label: 'Relevance' },
  { key: 'problem_solving', label: 'Problem-solving' },
  { key: 'communication', label: 'Communication' },
];

export default function InterviewSessionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [answerText, setAnswerText] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState('');

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const [sessionRes, answersRes] = await Promise.all([
      supabase.from('interview_sessions').select('*').eq('id', id).maybeSingle(),
      supabase.from('interview_answers').select('*').eq('session_id', id).order('created_at'),
    ]);
    if (sessionRes.error) setError(sessionRes.error.message);
    else setSession(sessionRes.data);
    if (!answersRes.error) setAnswers((answersRes.data ?? []) as InterviewAnswer[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [id]);

  const submitAnswer = async (index: number, question: string) => {
    const answer = (answerText[index] ?? '').trim();
    if (!answer) {
      setSubmitError('Write an answer before submitting.');
      return;
    }
    setSubmitError('');
    setSubmitting(index);
    try {
      const feedback = await callAi<InterviewFeedback>(
        'evaluate_answer',
        `Interview question: ${question}\n\nCandidate answer: ${answer}`
      );
      const { data: saved, error: err } = await supabase
        .from('interview_answers')
        .insert({ session_id: id, question, answer, feedback })
        .select()
        .single();
      if (err) throw new Error(err.message);
      setAnswers((a) => [...a, saved as InterviewAnswer]);
      setAnswerText((t) => ({ ...t, [index]: '' }));
      // mark session completed when every question has an answer
      if (session && answers.length + 1 >= session.questions.length) {
        await supabase.from('interview_sessions').update({ status: 'completed' }).eq('id', id);
      }
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Evaluation failed. Your answer is kept below — please try again.');
    } finally {
      setSubmitting(null);
    }
  };

  if (loading) return <LoadingState />;
  if (error || !session)
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorState message={error || 'Session not found.'} onRetry={() => navigate('/interview')} />
      </div>
    );

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader
        title={`${session.category} practice`}
        description={`${session.target_role} · ${session.difficulty} · ${session.questions.length} questions`}
        action={
          <Link to="/interview/history" className="btn-secondary">
            History
          </Link>
        }
      />

      <div className="flex items-start gap-2 rounded-xl bg-electric-50 dark:bg-electric-500/10 border border-electric-100 dark:border-electric-500/20 px-4 py-3 text-sm text-electric-800 dark:text-electric-200 mb-6">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        Feedback scores are AI guidance to help you improve — not a measure of employability.
      </div>

      {submitError && (
        <div className="mb-6 flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          {submitError}
        </div>
      )}

      <div className="space-y-5">
        {session.questions.map((q, i) => {
          const existing = answers.find((a) => a.question === q.question);
          return (
            <div key={i} className="card p-6">
              <div className="flex items-start gap-3 mb-4">
                <span className="h-7 w-7 rounded-full bg-electric-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <span className="badge bg-slate-100 dark:bg-navy-800 text-slate-500 dark:text-slate-400 capitalize mb-2">
                    {q.type}
                  </span>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{q.question}</p>
                  {q.hint && (
                    <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                      Strong answers cover: {q.hint}
                    </p>
                  )}
                </div>
              </div>

              {existing ? (
                <FeedbackView answer={existing} />
              ) : (
                <div>
                  <textarea
                    className="input min-h-[120px]"
                    placeholder="Write your answer here..."
                    value={answerText[i] ?? ''}
                    onChange={(e) => setAnswerText((t) => ({ ...t, [i]: e.target.value }))}
                  />
                  <button
                    className="btn-primary mt-3"
                    disabled={submitting === i || !(answerText[i] ?? '').trim()}
                    onClick={() => submitAnswer(i, q.question)}
                  >
                    {submitting === i ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Evaluating...</>
                    ) : (
                      <><Sparkles className="h-4 w-4" /> Submit for feedback</>
                    )}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FeedbackView({ answer }: { answer: InterviewAnswer }) {
  const fb = answer.feedback;
  return (
    <div className="rounded-xl bg-slate-50 dark:bg-navy-900/60 border border-slate-200 dark:border-navy-800 p-4">
      <div className="flex items-center gap-2 mb-3">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        <span className="text-sm font-semibold text-slate-900 dark:text-white">
          Your answer · overall {fb.overall}/100
        </span>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">{answer.answer}</p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
        {CRITERIA.map((c) => (
          <div key={c.key} className="text-center">
            <p className="font-display text-lg font-bold text-electric-600">{fb[c.key] as number}</p>
            <p className="text-[10px] text-slate-400 leading-tight">{c.label}</p>
          </div>
        ))}
      </div>
      {fb.summary && <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">{fb.summary}</p>}
      <div className="grid sm:grid-cols-2 gap-4">
        {fb.strengths?.length > 0 && (
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wide text-emerald-600 mb-1.5">Strengths</h5>
            <ul className="space-y-1">
              {fb.strengths.map((s, i) => (
                <li key={i} className="text-xs text-slate-600 dark:text-slate-300">• {s}</li>
              ))}
            </ul>
          </div>
        )}
        {fb.improvements?.length > 0 && (
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wide text-amber-600 mb-1.5">Improve</h5>
            <ul className="space-y-1">
              {fb.improvements.map((s, i) => (
                <li key={i} className="text-xs text-slate-600 dark:text-slate-300">• {s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
