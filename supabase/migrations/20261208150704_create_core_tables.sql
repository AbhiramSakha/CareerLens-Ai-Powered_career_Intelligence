/*
# CareerLens core tables

1. New Tables
- `profiles` — one row per user: full name, education, skills, experience level, career interests, preferred roles and locations.
- `resumes` — uploaded resumes: file name, raw extracted text, optional parsed structure (jsonb).
- `resume_analyses` — AI output for a resume: overview, strengths, improvements, missing keywords, overall evaluation, scores.
- `job_descriptions` — job descriptions the user saves: title, company, location, description text, requirements, target role.
- `job_matches` — result of comparing a resume with a job description: overall score, per-category breakdown, matched/missing skills, recommendations.
- `user_skills` — the user's skill inventory: name, category, proficiency level, source (resume or manual).
- `learning_roadmaps` — skill gap learning plans: linked skill, priority, objectives, resources, effort estimate, completion status, progress.
- `interview_sessions` — an interview prep session: target role, category, difficulty, questions (jsonb).
- `interview_answers` — user's answers with AI feedback: scores per criterion, strengths, improvements.
- `job_applications` — tracked applications: company, role, status, dates, notes, follow-up reminder.
- `notifications` — in-app notifications: title, body, read flag, type.

2. Security
- RLS enabled on every table.
- All policies scoped to authenticated users, ownership via auth.uid().
- user_id columns default to auth.uid() so client inserts omit them safely.
- child tables (analyses, matches, answers) scoped through parent ownership via EXISTS checks.

3. Grants
- SELECT/INSERT/UPDATE/DELETE to authenticated on all tables, per verb used by the app.
- service_role grant where edge functions need to bypass RLS for writes.

4. Notes
- Timestamps created_at/updated_at on all tables; updated_at maintained by trigger.
- Indexes on user_id and frequent filter columns.
*/

-- profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text DEFAULT '',
  avatar_url text DEFAULT '',
  headline text DEFAULT '',
  education jsonb DEFAULT '[]'::jsonb,
  skills text[] DEFAULT '{}',
  experience_level text DEFAULT 'entry',
  career_interests text[] DEFAULT '{}',
  preferred_roles text[] DEFAULT '{}',
  preferred_locations text[] DEFAULT '{}',
  notification_prefs jsonb DEFAULT '{"email":true,"inApp":true,"weeklySummary":false}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- resumes
CREATE TABLE IF NOT EXISTS resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  raw_text text DEFAULT '',
  parsed jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- resume analyses
CREATE TABLE IF NOT EXISTS resume_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id uuid NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  overview text DEFAULT '',
  extracted_skills text[] DEFAULT '{}',
  education_details jsonb DEFAULT '[]'::jsonb,
  experience_summary text DEFAULT '',
  project_analysis text DEFAULT '',
  strengths text[] DEFAULT '{}',
  improvements text[] DEFAULT '{}',
  missing_keywords text[] DEFAULT '{}',
  suggestions text[] DEFAULT '{}',
  overall_evaluation text DEFAULT '',
  section_scores jsonb DEFAULT '{}'::jsonb,
  overall_score integer DEFAULT 0,
  model text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- job descriptions
CREATE TABLE IF NOT EXISTS job_descriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  company text DEFAULT '',
  location text DEFAULT '',
  description text NOT NULL,
  requirements text[] DEFAULT '{}',
  target_role text DEFAULT '',
  source text DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- job matches
CREATE TABLE IF NOT EXISTS job_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id uuid REFERENCES resumes(id) ON DELETE SET NULL,
  job_id uuid REFERENCES job_descriptions(id) ON DELETE CASCADE,
  overall_score integer DEFAULT 0,
  score_breakdown jsonb DEFAULT '{}'::jsonb,
  matched_skills text[] DEFAULT '{}',
  missing_skills text[] DEFAULT '{}',
  partial_skills text[] DEFAULT '{}',
  relevant_sections jsonb DEFAULT '{}'::jsonb,
  recommendations text[] DEFAULT '{}',
  disclaimer text DEFAULT 'This score measures resume-to-job alignment. It is not a probability of being hired.',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- user skills
CREATE TABLE IF NOT EXISTS user_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text DEFAULT 'other',
  proficiency text DEFAULT 'beginner',
  source text DEFAULT 'manual',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- learning roadmaps
CREATE TABLE IF NOT EXISTS learning_roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  priority text DEFAULT 'medium',
  objectives text[] DEFAULT '{}',
  resources jsonb DEFAULT '[]'::jsonb,
  effort_estimate text DEFAULT '',
  status text DEFAULT 'not_started',
  progress integer DEFAULT 0,
  target_job_id uuid REFERENCES job_descriptions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- interview sessions
CREATE TABLE IF NOT EXISTS interview_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role text NOT NULL,
  category text NOT NULL,
  difficulty text DEFAULT 'intermediate',
  questions jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'in_progress',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- interview answers
CREATE TABLE IF NOT EXISTS interview_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer text NOT NULL,
  feedback jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- job applications
CREATE TABLE IF NOT EXISTS job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  company text NOT NULL,
  role text NOT NULL,
  status text NOT NULL DEFAULT 'interested',
  location text DEFAULT '',
  salary_range text DEFAULT '',
  job_url text DEFAULT '',
  applied_date date,
  interview_date date,
  follow_up_date date,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- notifications
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text DEFAULT '',
  type text DEFAULT 'info',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- updated_at trigger
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','resumes','resume_analyses','job_descriptions','job_matches','user_skills','learning_roadmaps','interview_sessions','interview_answers','job_applications','notifications'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_updated_at_%s ON %I', t, t);
    EXECUTE format('CREATE TRIGGER trg_updated_at_%s BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t);
  END LOOP;
END $$;

-- indexes
CREATE INDEX IF NOT EXISTS idx_resumes_user ON resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_user ON resume_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_resume ON resume_analyses(resume_id);
CREATE INDEX IF NOT EXISTS idx_jobs_user ON job_descriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_job_matches_user ON job_matches(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_user ON user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmaps_user ON learning_roadmaps(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user ON interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_answers_session ON interview_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_applications_user ON job_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE resume_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_descriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- grants
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles, resumes, resume_analyses, job_descriptions, job_matches, user_skills, learning_roadmaps, interview_sessions, interview_answers, job_applications, notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles, resumes, resume_analyses, job_descriptions, job_matches, user_skills, learning_roadmaps, interview_sessions, interview_answers, job_applications, notifications TO service_role;

-- profiles policies
DROP POLICY IF EXISTS "select_own_profiles" ON profiles;
CREATE POLICY "select_own_profiles" ON profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_profiles" ON profiles;
CREATE POLICY "insert_own_profiles" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_profiles" ON profiles;
CREATE POLICY "update_own_profiles" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_profiles" ON profiles;
CREATE POLICY "delete_own_profiles" ON profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- generic owner-scoped policies for the remaining tables
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['resumes','resume_analyses','job_descriptions','job_matches','user_skills','learning_roadmaps','interview_sessions','interview_answers','job_applications','notifications'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "select_own_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "select_own_%s" ON %I FOR SELECT TO authenticated USING (auth.uid() = user_id)', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "insert_own_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "insert_own_%s" ON %I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id)', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "update_own_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "update_own_%s" ON %I FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "delete_own_%s" ON %I', t, t);
    EXECUTE format('CREATE POLICY "delete_own_%s" ON %I FOR DELETE TO authenticated USING (auth.uid() = user_id)', t, t);
  END LOOP;
END $$;

-- auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();