import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  runFitAnalysis,
  runResumeTailoring,
  runCoverLetterGeneration,
} from '../../services/agent/job-fit-agent.js';
import { streamFullAnalysis } from '../../services/agent/stream-agent.js';
import { supabaseAdmin } from '../../middleware/auth.js';

export const aiRoutes = Router();

const DEFAULT_PROVIDER = (process.env.LLM_PROVIDER || 'groq') as 'claude' | 'openai' | 'groq';
const providerSchema = z.enum(['claude', 'openai', 'groq']);

// Helper to get resume text
async function getResumeText(userId: string, resumeId?: string): Promise<string | null> {
  if (resumeId) {
    const { data } = await supabaseAdmin
      .from('resumes')
      .select('raw_text')
      .eq('id', resumeId)
      .eq('user_id', userId)
      .single();
    return data?.raw_text || null;
  }

  // Get active resume
  const { data } = await supabaseAdmin
    .from('resumes')
    .select('raw_text')
    .eq('user_id', userId)
    .eq('is_active', true)
    .single();

  return data?.raw_text || null;
}

// POST /api/ai/analyze-fit
const fitSchema = z.object({
  job_description: z.string().min(50, 'Job description must be at least 50 characters'),
  job_id: z.string().uuid().optional(),
  resume_id: z.string().uuid().optional(),
  resume_text: z.string().optional(),
  provider: providerSchema.default(DEFAULT_PROVIDER),
});

aiRoutes.post('/analyze-fit', async (req: Request, res: Response) => {
  try {
    const body = fitSchema.parse(req.body);

    // Get resume text from body, database, or return error
    let resumeText = body.resume_text;
    if (!resumeText) {
      resumeText = await getResumeText(req.userId!, body.resume_id) || undefined;
    }
    if (!resumeText) {
      res.status(400).json({ error: 'No resume found. Upload a resume or provide resume_text.' });
      return;
    }

    const result = await runFitAnalysis({
      userId: req.userId!,
      jobDescription: body.job_description,
      resumeText,
      jobId: body.job_id,
      resumeId: body.resume_id,
      provider: body.provider,
    });

    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    console.error('Fit analysis error:', err);
    res.status(500).json({ error: 'Analysis failed', details: (err as Error).message });
  }
});

// POST /api/ai/tailor-resume
const tailorSchema = z.object({
  job_description: z.string().min(50),
  job_id: z.string().uuid().optional(),
  resume_id: z.string().uuid().optional(),
  resume_text: z.string().optional(),
  provider: providerSchema.default(DEFAULT_PROVIDER),
});

aiRoutes.post('/tailor-resume', async (req: Request, res: Response) => {
  try {
    const body = tailorSchema.parse(req.body);

    let resumeText = body.resume_text;
    if (!resumeText) {
      resumeText = await getResumeText(req.userId!, body.resume_id) || undefined;
    }
    if (!resumeText) {
      res.status(400).json({ error: 'No resume found.' });
      return;
    }

    const result = await runResumeTailoring({
      userId: req.userId!,
      jobDescription: body.job_description,
      resumeText,
      jobId: body.job_id,
      resumeId: body.resume_id,
      provider: body.provider,
    });

    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    console.error('Tailoring error:', err);
    res.status(500).json({ error: 'Tailoring failed', details: (err as Error).message });
  }
});

// POST /api/ai/generate-cover-letter
const coverLetterSchema = z.object({
  job_description: z.string().min(50),
  job_id: z.string().uuid().optional(),
  resume_id: z.string().uuid().optional(),
  resume_text: z.string().optional(),
  company: z.string().min(1),
  job_title: z.string().min(1),
  tone: z.enum(['professional', 'enthusiastic', 'casual']).default('professional'),
  provider: providerSchema.default(DEFAULT_PROVIDER),
});

aiRoutes.post('/generate-cover-letter', async (req: Request, res: Response) => {
  try {
    const body = coverLetterSchema.parse(req.body);

    let resumeText = body.resume_text;
    if (!resumeText) {
      resumeText = await getResumeText(req.userId!, body.resume_id) || undefined;
    }
    if (!resumeText) {
      res.status(400).json({ error: 'No resume found.' });
      return;
    }

    const result = await runCoverLetterGeneration({
      userId: req.userId!,
      jobDescription: body.job_description,
      resumeText,
      jobId: body.job_id,
      resumeId: body.resume_id,
      provider: body.provider,
      company: body.company,
      jobTitle: body.job_title,
      tone: body.tone,
    });

    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    console.error('Cover letter error:', err);
    res.status(500).json({ error: 'Cover letter generation failed', details: (err as Error).message });
  }
});

// POST /api/ai/analyze-stream — Full pipeline via SSE
const streamSchema = z.object({
  job_description: z.string().min(50),
  job_id: z.string().uuid().optional(),
  resume_id: z.string().uuid().optional(),
  resume_text: z.string().optional(),
  provider: providerSchema.default(DEFAULT_PROVIDER),
  company: z.string().optional(),
  job_title: z.string().optional(),
  tone: z.enum(['professional', 'enthusiastic', 'casual']).default('professional'),
});

aiRoutes.post('/analyze-stream', async (req: Request, res: Response) => {
  try {
    const body = streamSchema.parse(req.body);

    let resumeText = body.resume_text;
    if (!resumeText) {
      resumeText = await getResumeText(req.userId!, body.resume_id) || undefined;
    }
    if (!resumeText) {
      res.status(400).json({ error: 'No resume found.' });
      return;
    }

    await streamFullAnalysis(res, {
      userId: req.userId!,
      jobDescription: body.job_description,
      resumeText,
      jobId: body.job_id,
      resumeId: body.resume_id,
      provider: body.provider,
      company: body.company,
      jobTitle: body.job_title,
      tone: body.tone,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    console.error('Stream analysis error:', err);
    res.status(500).json({ error: 'Stream analysis failed', details: (err as Error).message });
  }
});
