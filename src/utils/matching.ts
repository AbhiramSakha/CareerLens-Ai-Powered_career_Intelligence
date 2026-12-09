import type { ParsedResume, UserSkill } from '@/types';

export interface MatchBreakdown {
  technical_skills: number;
  required_coverage: number;
  experience: number;
  education: number;
  projects: number;
  keywords: number;
  semantic: number;
}

const CATEGORY_WEIGHTS: Record<keyof MatchBreakdown, number> = {
  technical_skills: 0.25,
  required_coverage: 0.2,
  experience: 0.15,
  education: 0.1,
  projects: 0.1,
  keywords: 0.1,
  semantic: 0.1,
};

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have', 'in',
  'is', 'it', 'its', 'of', 'on', 'or', 'our', 'that', 'the', 'their', 'this', 'to',
  'with', 'you', 'your', 'we', 'will', 'who', 'what', 'work', 'role', 'team', 'years',
  'experience', 'strong', 'good', 'must', 'should', 'can', 'using', 'etc', 'job',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

function termFreq(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
}

/**
 * Cosine similarity over term frequency vectors — a transparent, deterministic
 * lexical proxy for semantic overlap. Runs locally so scoring never depends on
 * an LLM inventing numbers.
 */
export function cosineSimilarity(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.length === 0 || tb.length === 0) return 0;
  const fa = termFreq(ta);
  const fb = termFreq(tb);
  let dot = 0;
  for (const [term, va] of fa) dot += va * (fb.get(term) ?? 0);
  const normA = Math.sqrt([...fa.values()].reduce((s, v) => s + v * v, 0));
  const normB = Math.sqrt([...fb.values()].reduce((s, v) => s + v * v, 0));
  if (normA === 0 || normB === 0) return 0;
  return dot / (normA * normB);
}

function normalizeSkill(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9+#. ]/g, '').trim();
}

function findSkillEvidence(resumeText: string, skill: string): 'full' | 'partial' | 'none' {
  const norm = normalizeSkill(skill);
  if (!norm) return 'none';
  const text = resumeText.toLowerCase();
  if (text.includes(norm)) return 'full';
  // partial: all words of the skill appear
  const words = norm.split(' ').filter((w) => w.length > 2);
  if (words.length > 1 && words.every((w) => text.includes(w))) return 'partial';
  return 'none';
}

export interface MatchInput {
  jobDescription: string;
  jobRequirements: string[];
  resumeText: string;
  parsedSkills: string[];
  userSkills: UserSkill[];
  parsedEducation: ParsedResume['education'];
  parsedExperience: ParsedResume['experience'];
  parsedProjects: ParsedResume['projects'];
  educationMentioned: boolean;
}

export interface MatchResult {
  breakdown: MatchBreakdown;
  matched: string[];
  missing: string[];
  partial: string[];
}

export function computeMatch(input: MatchInput): MatchResult {
  const { jobDescription, jobRequirements, resumeText } = input;

  const skillsToCheck = Array.from(
    new Set([
      ...jobRequirements,
      ...(input.userSkills.map((s) => s.name)),
      ...input.parsedSkills,
    ])
  ).filter((s) => s.trim().length > 1);

  const matched: string[] = [];
  const partial: string[] = [];
  const missing: string[] = [];

  for (const skill of skillsToCheck) {
    const evidence = findSkillEvidence(resumeText, skill);
    if (evidence === 'full') matched.push(skill);
    else if (evidence === 'partial') partial.push(skill);
    else missing.push(skill);
  }

  const skillCoverage = skillsToCheck.length > 0 ? matched.length / skillsToCheck.length : 0;
  const reqCoverage =
    jobRequirements.length > 0
      ? jobRequirements.filter((r) => findSkillEvidence(resumeText, r) !== 'none').length / jobRequirements.length
      : 0;

  // Experience relevance: overlap of experience lines with job text
  const experienceLines = (input.parsedExperience ?? []).join(' ');
  const expScore = experienceLines
    ? Math.min(1, cosineSimilarity(experienceLines, jobDescription) * 2.5)
    : 0;

  // Education relevance: degree/institution tokens present in job description
  const eduText = (input.parsedEducation ?? []).map((e) => `${e.degree} ${e.institution}`).join(' ');
  const eduScore = eduText && input.educationMentioned ? Math.min(1, cosineSimilarity(eduText, jobDescription) * 3) : input.educationMentioned ? 0.3 : 0;

  // Project relevance
  const projText = (input.parsedProjects ?? []).join(' ');
  const projScore = projText ? Math.min(1, cosineSimilarity(projText, jobDescription) * 2.5) : 0;

  // Keyword alignment: resume tokens that appear in the job description
  const jobTokens = new Set(tokenize(jobDescription));
  const resumeTokens = tokenize(resumeText);
  const uniqResume = new Set(resumeTokens);
  const keywordOverlap = uniqResume.size > 0
    ? [...uniqResume].filter((t) => jobTokens.has(t)).length / uniqResume.size
    : 0;

  // Whole-document semantic (lexical) similarity
  const semantic = cosineSimilarity(resumeText, jobDescription);

  const breakdown: MatchBreakdown = {
    technical_skills: Math.round(skillCoverage * 100),
    required_coverage: Math.round(reqCoverage * 100),
    experience: Math.round(expScore * 100),
    education: Math.round(eduScore * 100),
    projects: Math.round(projScore * 100),
    keywords: Math.round(keywordOverlap * 100),
    semantic: Math.round(semantic * 100),
  };

  const overall = (Object.keys(CATEGORY_WEIGHTS) as (keyof MatchBreakdown)[]).reduce(
    (sum, k) => sum + breakdown[k] * CATEGORY_WEIGHTS[k],
    0
  );

  return {
    breakdown: { ...breakdown, semantic: overall ? Math.round(overall) : 0 },
    matched,
    missing,
    partial,
  };
}

export const BREAKDOWN_LABELS: Record<keyof MatchBreakdown, string> = {
  technical_skills: 'Technical skill similarity',
  required_coverage: 'Required skill coverage',
  experience: 'Experience relevance',
  education: 'Education relevance',
  projects: 'Project relevance',
  keywords: 'Keyword alignment',
  semantic: 'Overall alignment',
};
