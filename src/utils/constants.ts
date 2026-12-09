export const SKILL_CATEGORIES = [
  'language',
  'framework',
  'database',
  'cloud',
  'data',
  'devops',
  'soft',
  'other',
] as const;

export const APPLICATION_STATUSES = [
  { value: 'interested', label: 'Interested', color: 'bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-300' },
  { value: 'applied', label: 'Applied', color: 'bg-electric-50 text-electric-700 dark:bg-electric-500/15 dark:text-electric-300' },
  { value: 'assessment', label: 'Assessment', color: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  { value: 'interview', label: 'Interview', color: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300' },
  { value: 'offer', label: 'Offer', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  { value: 'rejected', label: 'Rejected', color: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  { value: 'withdrawn', label: 'Withdrawn', color: 'bg-slate-100 text-slate-500 dark:bg-slate-500/10 dark:text-slate-400' },
] as const;

export const INTERVIEW_CATEGORIES = [
  'Python',
  'Java',
  'JavaScript',
  'React',
  'SQL',
  'Data Structures and Algorithms',
  'Machine Learning',
  'Data Analytics',
  'Backend Development',
  'REST APIs',
  'HR and Behavioral',
] as const;

export const STATUS_MAP = Object.fromEntries(
  APPLICATION_STATUSES.map((s) => [s.value, s])
);

export function statusLabel(value: string): string {
  return STATUS_MAP[value]?.label ?? value;
}

export function statusColor(value: string): string {
  return STATUS_MAP[value]?.color ?? APPLICATION_STATUSES[0].color;
}
