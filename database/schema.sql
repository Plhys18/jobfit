-- JobFit Database Schema
-- Run this in Supabase SQL Editor to set up the database

-- ═══════════════════════════════════════════════
-- PROFILES
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  full_name TEXT,
  email TEXT,
  bio TEXT,
  avatar_url TEXT,
  resume_raw_text TEXT,
  resume_json JSONB,
  target_roles TEXT[] DEFAULT '{}',
  skills_endorsed TEXT[] DEFAULT '{}',
  preferences JSONB DEFAULT '{}'::jsonb
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ═══════════════════════════════════════════════
-- RESUMES
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  version_number INT NOT NULL DEFAULT 1,
  file_name TEXT,
  raw_text TEXT NOT NULL,
  parsed_json JSONB,
  is_active BOOLEAN DEFAULT false,
  notes TEXT
);

CREATE INDEX idx_resumes_user ON resumes(user_id);
CREATE INDEX idx_resumes_active ON resumes(user_id, is_active) WHERE is_active = true;

-- ═══════════════════════════════════════════════
-- JOBS
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  source_url TEXT,
  source_platform TEXT,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  company_industry TEXT,
  job_description TEXT NOT NULL,
  requirements JSONB,
  posting_date TIMESTAMPTZ,
  deadline TIMESTAMPTZ,
  salary_min NUMERIC,
  salary_max NUMERIC,
  location TEXT,
  remote_type TEXT CHECK (remote_type IN ('fully_remote', 'hybrid', 'on_site')),
  parsed_skills TEXT[] DEFAULT '{}',
  parsed_experience INT,
  fit_score NUMERIC,
  notes TEXT
);

CREATE INDEX idx_jobs_user ON jobs(user_id);
CREATE INDEX idx_jobs_company ON jobs(user_id, company);

-- ═══════════════════════════════════════════════
-- APPLICATIONS
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  applied_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'saved'
    CHECK (status IN ('saved', 'applied', 'phone_screen', 'interview', 'offer', 'rejected', 'withdrawn')),
  company TEXT NOT NULL,
  job_title TEXT NOT NULL,
  source_url TEXT,
  tailored_resume_used UUID REFERENCES resumes(id),
  cover_letter_generated TEXT,
  internal_notes TEXT,
  last_updated TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_applications_user ON applications(user_id);
CREATE INDEX idx_applications_status ON applications(user_id, status);

-- ═══════════════════════════════════════════════
-- APPLICATION EVENTS (timeline)
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS application_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_date TIMESTAMPTZ DEFAULT now(),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_events_application ON application_events(application_id);

-- ═══════════════════════════════════════════════
-- AI ANALYSES
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS ai_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  analysis_type TEXT NOT NULL
    CHECK (analysis_type IN ('fit_analysis', 'resume_tailoring', 'cover_letter')),
  input_job_description TEXT,
  input_resume_id UUID REFERENCES resumes(id),
  llm_provider TEXT NOT NULL,
  llm_model TEXT NOT NULL,
  reasoning_steps JSONB DEFAULT '[]'::jsonb,
  output_summary TEXT,
  output_full JSONB,
  tokens_used INT,
  cost_estimate NUMERIC
);

CREATE INDEX idx_analyses_user ON ai_analyses(user_id);
CREATE INDEX idx_analyses_job ON ai_analyses(job_id);

-- ═══════════════════════════════════════════════
-- RESUME TAILORING SUGGESTIONS
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS resume_tailoring (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES ai_analyses(id) ON DELETE CASCADE,
  suggestion_type TEXT,
  original_text TEXT,
  suggested_text TEXT,
  reason TEXT,
  accepted BOOLEAN,
  applied_at TIMESTAMPTZ
);

-- ═══════════════════════════════════════════════
-- COVER LETTERS
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS cover_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id),
  analysis_id UUID REFERENCES ai_analyses(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  job_title TEXT,
  company TEXT,
  cover_letter_md TEXT NOT NULL,
  used_at TIMESTAMPTZ
);

CREATE INDEX idx_cover_letters_user ON cover_letters(user_id);

-- ═══════════════════════════════════════════════
-- ANALYTICS SNAPSHOTS
-- ═══════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_applications INT DEFAULT 0,
  applications_by_status JSONB DEFAULT '{}'::jsonb,
  avg_response_days NUMERIC,
  interviews_from_tailored NUMERIC DEFAULT 0,
  interviews_from_standard NUMERIC DEFAULT 0,
  most_effective_resume_version UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_snapshots_user_date ON analytics_snapshots(user_id, snapshot_date);

-- ═══════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE resume_tailoring ENABLE ROW LEVEL SECURITY;
ALTER TABLE cover_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_snapshots ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own
CREATE POLICY profiles_select ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY profiles_update ON profiles FOR UPDATE USING (auth.uid() = id);

-- Resumes: users own their resumes
CREATE POLICY resumes_all ON resumes FOR ALL USING (auth.uid() = user_id);

-- Jobs: users own their jobs
CREATE POLICY jobs_all ON jobs FOR ALL USING (auth.uid() = user_id);

-- Applications: users own their applications
CREATE POLICY applications_all ON applications FOR ALL USING (auth.uid() = user_id);

-- Events: accessible through application ownership
CREATE POLICY events_select ON application_events FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM applications WHERE applications.id = application_events.application_id
    AND applications.user_id = auth.uid()
  ));
CREATE POLICY events_insert ON application_events FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM applications WHERE applications.id = application_events.application_id
    AND applications.user_id = auth.uid()
  ));

-- AI analyses: users own their analyses
CREATE POLICY analyses_all ON ai_analyses FOR ALL USING (auth.uid() = user_id);

-- Resume tailoring: accessible through analysis ownership
CREATE POLICY tailoring_select ON resume_tailoring FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM ai_analyses WHERE ai_analyses.id = resume_tailoring.analysis_id
    AND ai_analyses.user_id = auth.uid()
  ));

-- Cover letters: users own their cover letters
CREATE POLICY cover_letters_all ON cover_letters FOR ALL USING (auth.uid() = user_id);

-- Analytics: users own their snapshots
CREATE POLICY snapshots_all ON analytics_snapshots FOR ALL USING (auth.uid() = user_id);
