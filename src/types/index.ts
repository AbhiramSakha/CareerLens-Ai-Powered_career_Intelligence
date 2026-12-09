export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string;
  headline: string;
  education: EducationEntry[];
  skills: string[];
  experience_level: string;
  career_interests: string[];
  preferred_roles: string[];
  preferred_locations: string[];
  notification_prefs: NotificationPrefs;
  created_at: string;
  updated_at: string;
}

export interface EducationEntry {
  degree: string;
  institution: string;
  year: string;
}

export interface NotificationPrefs {
  email: boolean;
  inApp: boolean;
  weeklySummary: boolean;
}

export interface Resume {
  id: string;
  user_id: string;
  file_name: string;
  raw_text: string;
  parsed: ParsedResume;
  created_at: string;
}

export interface ParsedResume {
  name?: string;
  email?: string;
  phone?: string;
  education?: EducationEntry[];
  skills?: string[];
  experience?: string[];
  projects?: string[];
  certifications?: string[];
}

export interface ResumeAnalysis {
  id: string;
  user_id: string;
  resume_id: string;
  overview: string;
  extracted_skills: string[];
  education_details: EducationEntry[];
  experience_summary: string;
  project_analysis: string;
  strengths: string[];
  improvements: string[];
  missing_keywords: string[];
  suggestions: string[];
  overall_evaluation: string;
  section_scores: Record<string, number>;
  overall_score: number;
  model: string;
  created_at: string;
}

export interface JobDescription {
  id: string;
  user_id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  requirements: string[];
  target_role: string;
  source: string;
  created_at: string;
}

export interface JobMatch {
  id: string;
  user_id: string;
  resume_id: string | null;
  job_id: string | null;
  overall_score: number;
  score_breakdown: Record<string, number>;
  matched_skills: string[];
  missing_skills: string[];
  partial_skills: string[];
  recommendations: string[];
  created_at: string;
}

export interface UserSkill {
  id: string;
  user_id: string;
  name: string;
  category: string;
  proficiency: string;
  source: string;
  created_at: string;
}

export interface Resource {
  title: string;
  url: string;
  type: string;
}

export interface RoadmapItem {
  id: string;
  user_id: string;
  skill_name: string;
  priority: string;
  objectives: string[];
  resources: Resource[];
  effort_estimate: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progress: number;
  target_job_id: string | null;
  created_at: string;
}

export interface InterviewQuestion {
  question: string;
  type: string;
  hint: string;
}

export interface InterviewSession {
  id: string;
  user_id: string;
  target_role: string;
  category: string;
  difficulty: string;
  questions: InterviewQuestion[];
  status: string;
  created_at: string;
}

export interface InterviewFeedback {
  technical_correctness: number;
  clarity: number;
  relevance: number;
  problem_solving: number;
  communication: number;
  overall: number;
  strengths: string[];
  improvements: string[];
  summary: string;
}

export interface InterviewAnswer {
  id: string;
  user_id: string;
  session_id: string;
  question: string;
  answer: string;
  feedback: InterviewFeedback;
  created_at: string;
}

export type ApplicationStatus =
  | 'interested'
  | 'applied'
  | 'assessment'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export interface JobApplication {
  id: string;
  user_id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  location: string;
  salary_range: string;
  job_url: string;
  applied_date: string | null;
  interview_date: string | null;
  follow_up_date: string | null;
  notes: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  created_at: string;
}
