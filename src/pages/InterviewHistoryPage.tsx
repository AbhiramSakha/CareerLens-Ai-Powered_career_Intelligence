import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessagesSquare, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { InterviewSession, InterviewAnswer } from '@/types';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';

export default function InterviewHistoryPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [answers, setAnswers] = useState<Record<string, InterviewAnswer[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    const [sessionsRes, answersRes] = await Promise.all([
      supabase.from('interview_sessions').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('interview_answers').select('*').order('created_at', { ascending: false }),
    ]);
    if (sessionsRes.error) setError(sessionsRes.error.message);
    setSessions((sessionsRes.data ?? []) as InterviewSession[]);
    if (!answersRes.error) {
      const grouped: Record<string, InterviewAnswer[]> = {};
      for (const a of (answersRes.data ?? []) as InterviewAnswer[]) {
        grouped[a.session_id] = [...(grouped[a.session_id] ?? []), a];
      }
      setAnswers(grouped);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const deleteSession = async (id: string) => {
    await supabase.from('interview_sessions').delete().eq('id', id);
    setConfirmDelete(null);
    load();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader
        title="Interview history"
        description="All your practice sessions with scores from answered questions."
        action={
          <Link to="/interview" className="btn-primary">
            New session
          </Link>
        }
      />
      {sessions.length === 0 ? (
        <EmptyState
          icon={<MessagesSquare className="h-6 w-6 text-electric-600" />}
          title="No sessions yet"
          description="Start a practice session to build your interview history."
          action={
            <Link to="/interview" className="btn-primary">
              Start practicing
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const sessionAnswers = answers[s.id] ?? [];
            const avg = sessionAnswers.length
              ? Math.round(sessionAnswers.reduce((sum, a) => sum + (a.feedback?.overall ?? 0), 0) / sessionAnswers.length)
              : null;
            return (
              <div key={s.id} className="card p-5 flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-electric-50 dark:bg-electric-500/10 flex items-center justify-center shrink-0">
                  <MessagesSquare className="h-5 w-5 text-electric-600" />
                </div>
                <button onClick={() => navigate(`/interview/${s.id}`)} className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {s.target_role} · {s.category}
                  </p>
                  <p className="text-xs text-slate-400">
                    {sessionAnswers.length}/{s.questions.length} answered ·{' '}
                    {new Date(s.created_at).toLocaleDateString()}
                    {avg !== null ? ` · avg score ${avg}` : ''}
                  </p>
                </button>
                {avg !== null && (
                  <span className={`font-display text-lg font-bold ${avg >= 70 ? 'text-emerald-600' : avg >= 50 ? 'text-amber-600' : 'text-red-500'}`}>
                    {avg}
                  </span>
                )}
                {confirmDelete === s.id ? (
                  <div className="flex items-center gap-2">
                    <button className="btn-danger text-xs px-3 py-1.5" onClick={() => deleteSession(s.id)}>Confirm</button>
                    <button className="btn-secondary text-xs px-3 py-1.5" onClick={() => setConfirmDelete(null)}>Cancel</button>
                  </div>
                ) : (
                  <button className="p-2 text-slate-400 hover:text-red-600 transition" onClick={() => setConfirmDelete(s.id)} aria-label="Delete session">
                    <Trash2 className="h-5 w-5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
