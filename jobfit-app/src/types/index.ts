// ── Core Domain Types ──

export type ApplicationStatus =
  | 'saved'
  | 'applied'
  | 'phone_screen'
  | 'interview'
  | 'offer'
  | 'rejected'
  | 'withdrawn';

export type LLMProvider = 'claude' | 'openai' | 'groq';

export type RemoteType = 'fully_remote' | 'hybrid' | 'on_site';

export type AnalysisType = 'fit_analysis' | 'resume_tailoring' | 'cover_letter';

export type FitClassification = 'strong_fit' | 'fit' | 'possible' | 'weak' | 'poor';

// ── User & Profile ──

export interface Profile {
  id: string;
  created_at: string;
  updated_at: string;
  full_name: string;
  email: string;
  bio: string | null;
  avatar_url: string | null;
  resume_raw_text: string | null;
  resume_json: ResumeJSON | null;
  target_roles: string[];
  skills_endorsed: string[];
  preferences: Record<string, unknown>;
}

export interface ResumeJSON {
  contact: {
    name: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
  };
  summary?: string;
  skills: string[];
  experience: ResumeExperience[];
  education: ResumeEducation[];
  certifications?: string[];
  projects?: ResumeProject[];
}

export interface ResumeExperience {
  company: string;
  title: string;
  start_date: string;
  end_date: string | null;
  location?: string;
  bullets: string[];
}

export interface ResumeEducation {
  institution: string;
  degree: string;
  field: string;
  graduation_date: string;
  gpa?: string;
}

export interface ResumeProject {
  name: string;
  description: string;
  tech_stack: string[];
  url?: string;
}

// ── Resume ──

export interface Resume {
  id: string;
  user_id: string;
  created_at: string;
  version_number: number;
  file_name: string;
  raw_text: string;
  parsed_json: ResumeJSON | null;
  is_active: boolean;
  notes: string | null;
}

// ── Job ──

export interface Job {
  id: string;
  user_id: string;
  created_at: string;
  source_url: string | null;
  source_platform: string | null;
  title: string;
  company: string;
  company_industry: string | null;
  job_description: string;
  requirements: {
    required_skills: string[];
    nice_to_have: string[];
    years_experience?: number;
  } | null;
  posting_date: string | null;
  deadline: string | null;
  salary_min: number | null;
  salary_max: number | null;
  location: string | null;
  remote_type: RemoteType | null;
  parsed_skills: string[];
  parsed_experience: number | null;
  fit_score: number | null;
  notes: string | null;
}

// ── Application ──

export interface Application {
  id: string;
  user_id: string;
  job_id: string | null;
  created_at: string;
  applied_at: string | null;
  status: ApplicationStatus;
  company: string;
  job_title: string;
  source_url: string | null;
  tailored_resume_used: string | null;
  cover_letter_generated: string | null;
  internal_notes: string | null;
  last_updated: string;
  job?: Job;
  events?: ApplicationEvent[];
}

export interface ApplicationEvent {
  id: string;
  application_id: string;
  event_type: string;
  event_date: string;
  notes: string | null;
  created_at: string;
}

// ── AI Agent ──

export interface AgentStep {
  id: string;
  step_number: number;
  phase: string;
  action: string;
  description: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  result?: Record<string, unknown>;
  reasoning?: string;
  duration_ms?: number;
}

export interface FitAnalysisResult {
  analysis_id: string;
  fit_score: number;
  classification: FitClassification;
  reasoning_steps: AgentStep[];
  summary: string;
  matched_skills: string[];
  missing_skills: { skill: string; importance: 'high' | 'medium' | 'low' }[];
  experience_match: {
    required_years: number;
    resume_years: number;
    match: boolean;
  };
  gap_analysis: {
    skill: string;
    importance: string;
    learnable: boolean;
  }[];
}

export interface TailoringSuggestion {
  id: string;
  type: 'highlight_skill' | 'reorder_section' | 'add_achievement' | 'reword_experience';
  section: string;
  original_text: string;
  suggested_text: string;
  reason: string;
  confidence: number;
  accepted: boolean | null;
}

export interface TailoringResult {
  analysis_id: string;
  suggestions: TailoringSuggestion[];
  reasoning_steps: AgentStep[];
  tailored_resume_preview: string;
}

export interface CoverLetterResult {
  cover_letter_id: string;
  analysis_id: string;
  cover_letter_md: string;
  reasoning_steps: AgentStep[];
  key_talking_points: string[];
}

// ── Analytics ──

export interface AnalyticsOverview {
  total_applications: number;
  applications_by_status: Record<ApplicationStatus, number>;
  avg_days_to_response: number;
  response_rate: number;
  interview_rate: number;
  offer_rate: number;
}
