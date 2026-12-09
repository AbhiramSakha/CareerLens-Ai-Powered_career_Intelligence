import { useEffect, useState } from 'react';
import { Plus, Trash2, Loader2, Sparkles, Map as MapIcon, ExternalLink } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { callAi } from '@/services/ai';
import type { RoadmapItem, JobMatch, Resource } from '@/types';
import { LoadingState, ErrorState, EmptyState, PageHeader } from '@/components/common/States';

const PRIORITIES = ['high', 'medium', 'low'];
const STATUS_STYLES: Record<string, string> = {
  not_started: 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300',
  in_progress: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  completed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

export default function RoadmapPage() {
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [gaps, setGaps] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [generating, setGenerating] = useState<string | null>(null);
  const [genError, setGenError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    const [roadmapRes, matchRes] = await Promise.all([
      supabase.from('learning_roadmaps').select('*').order('created_at', { ascending: false }),
      supabase.from('job_matches').select('missing_skills').order('created_at', { ascending: false }).limit(20),
    ]);
    if (roadmapRes.error) setError(roadmapRes.error.message);
    setItems((roadmapRes.data ?? []) as RoadmapItem[]);
    // skills missing in recent matches but not already on the roadmap
    const onRoadmap = new Set(((roadmapRes.data ?? []) as RoadmapItem[]).map((i) => i.skill_name.toLowerCase()));
    const counts = new Map<string, number>();
    for (const m of (matchRes.data ?? []) as Pick<JobMatch, 'missing_skills'>[]) {
      for (const s of m.missing_skills ?? []) {
        const key = s.trim();
        if (key && !onRoadmap.has(key.toLowerCase())) counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    setGaps([...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name]) => name));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const addItem = async (skillName: string, priority: string) => {
    if (!skillName.trim()) return;
    const { error: err } = await supabase.from('learning_roadmaps').insert({
      skill_name: skillName.trim(),
      priority,
      status: 'not_started',
    });
    if (err) {
      setError(err.message);
      return;
    }
    setNewSkill('');
    load();
  };

  const generatePlan = async (item: RoadmapItem) => {
    setGenerating(item.id);
    setGenError('');
    try {
      const output = await callAi<{ objectives: string[]; resources: Resource[]; effort_estimate: string }>(
        'generate_roadmap',
        `Skill to learn: ${item.skill_name}. Priority: ${item.priority}.`
      );
      const { error: err } = await supabase
        .from('learning_roadmaps')
        .update({
          objectives: output.objectives ?? [],
          resources: output.resources ?? [],
          effort_estimate: output.effort_estimate ?? '',
          status: (output.objectives?.length ?? 0) > 0 ? 'in_progress' : item.status,
          progress: 0,
        })
        .eq('id', item.id);
      if (err) throw new Error(err.message);
      load();
    } catch (e) {
      setGenError(e instanceof Error ? e.message : 'Could not generate the plan. Please try again.');
    } finally {
      setGenerating(null);
    }
  };

  const cycleStatus = async (item: RoadmapItem) => {
    const next = item.status === 'not_started' ? 'in_progress' : item.status === 'in_progress' ? 'completed' : 'not_started';
    const progress = next === 'completed' ? 100 : next === 'in_progress' ? 40 : 0;
    const { error: err } = await supabase
      .from('learning_roadmaps')
      .update({ status: next, progress })
      .eq('id', item.id);
    if (err) {
      setError(err.message);
      return;
    }
    load();
  };

  const deleteItem = async (id: string) => {
    await supabase.from('learning_roadmaps').delete().eq('id', id);
    load();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title="Learning roadmap"
        description="Plan what to learn next, with objectives, resources, and progress tracking."
      />

      {genError && (
        <div className="mb-6 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {genError}
        </div>
      )}

      {/* Add */}
      <div className="card p-5 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            className="input flex-1"
            placeholder="Skill to learn (e.g. Kubernetes)"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem(newSkill, newPriority)}
          />
          <select className="input sm:w-40" value={newPriority} onChange={(e) => setNewPriority(e.target.value)}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p} priority</option>
            ))}
          </select>
          <button className="btn-primary" onClick={() => addItem(newSkill, newPriority)} disabled={!newSkill.trim()}>
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
        {gaps.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">From your recent job matches</p>
            <div className="flex flex-wrap gap-2">
              {gaps.map((g) => (
                <button
                  key={g}
                  onClick={() => addItem(g, 'high')}
                  className="badge bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:ring-2 hover:ring-amber-300 transition"
                >
                  <Plus className="h-3 w-3" /> {g}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<MapIcon className="h-6 w-6 text-electric-600" />}
          title="Your roadmap is empty"
          description="Add a skill manually or pick one from your job match gaps above, then generate a learning plan for it."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="card p-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{item.skill_name}</h3>
                    <span className={`badge capitalize ${STATUS_STYLES[item.status] ?? STATUS_STYLES.not_started}`}>
                      {item.status.replace('_', ' ')}
                    </span>
                    <span className={`badge capitalize ${
                      item.priority === 'high'
                        ? 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
                        : item.priority === 'medium'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300'
                    }`}>
                      {item.priority} priority
                    </span>
                  </div>
                  {item.effort_estimate && (
                    <p className="text-xs text-slate-400 mt-1">Estimated effort: {item.effort_estimate}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    className="btn-secondary text-xs px-3 py-2"
                    onClick={() => generatePlan(item)}
                    disabled={generating === item.id}
                  >
                    {generating === item.id ? (
                      <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating...</>
                    ) : (
                      <><Sparkles className="h-3.5 w-3.5" /> {item.objectives.length > 0 ? 'Regenerate plan' : 'Generate plan'}</>
                    )}
                  </button>
                  <button className="btn-secondary text-xs px-3 py-2" onClick={() => cycleStatus(item)}>
                    Mark {item.status === 'not_started' ? 'in progress' : item.status === 'in_progress' ? 'done' : 'not started'}
                  </button>
                  <button className="p-2 text-slate-400 hover:text-red-600 transition" onClick={() => deleteItem(item.id)} aria-label={`Delete ${item.skill_name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Progress */}
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Progress</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{item.progress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-navy-800">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-700 ${item.status === 'completed' ? 'bg-emerald-500' : 'bg-electric-600'}`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>

              {/* Plan */}
              {item.objectives.length > 0 && (
                <div className="mt-5 grid md:grid-cols-2 gap-5">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Learning objectives</h4>
                    <ul className="space-y-1.5">
                      {item.objectives.map((o, i) => (
                        <li key={i} className="flex gap-2 text-sm text-slate-600 dark:text-slate-300">
                          <span className="h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 bg-electric-600" />
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {item.resources.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Suggested resources</h4>
                      <ul className="space-y-1.5">
                        {item.resources.map((r, i) => (
                          <li key={i} className="text-sm">
                            {r.url ? (
                              <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-electric-600 dark:text-electric-400 hover:underline inline-flex items-center gap-1">
                                {r.title} <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-slate-600 dark:text-slate-300">{r.title}</span>
                            )}
                            <span className="text-xs text-slate-400 ml-2 capitalize">{r.type}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
