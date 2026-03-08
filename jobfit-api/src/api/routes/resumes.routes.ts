import { Router, Request, Response } from 'express';
import OpenAI from 'openai';
import { supabaseAdmin } from '../../middleware/auth.js';

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

export const resumesRoutes = Router();

// POST /api/resumes/extract-image
resumesRoutes.post('/extract-image', async (req: Request, res: Response) => {
  try {
    const { base64, mimeType } = req.body as { base64: string; mimeType: string };
    if (!base64 || !mimeType) {
      res.status(400).json({ error: 'Missing base64 or mimeType' });
      return;
    }

    const response = await groq.chat.completions.create({
      model: 'llama-3.2-11b-vision-preview',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${base64}` },
            },
            {
              type: 'text',
              text: 'Extract all text from this resume image. Output only the extracted text, preserving the structure as much as possible. No commentary.',
            },
          ],
        },
      ],
      max_tokens: 4096,
    });

    const text = response.choices[0]?.message?.content || '';
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: 'Failed to extract text from image', details: (err as Error).message });
  }
});

// GET /api/resumes
resumesRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .select('*')
      .eq('user_id', req.userId!)
      .order('version_number', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch resumes', details: (err as Error).message });
  }
});

// POST /api/resumes
resumesRoutes.post('/', async (req: Request, res: Response) => {
  try {
    // Get next version number
    const { data: existing } = await supabaseAdmin
      .from('resumes')
      .select('version_number')
      .eq('user_id', req.userId!)
      .order('version_number', { ascending: false })
      .limit(1);

    const nextVersion = (existing?.[0]?.version_number || 0) + 1;

    const { data, error } = await supabaseAdmin
      .from('resumes')
      .insert({
        user_id: req.userId!,
        version_number: nextVersion,
        ...req.body,
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create resume', details: (err as Error).message });
  }
});

// POST /api/resumes/:id/set-active
resumesRoutes.post('/:id/set-active', async (req: Request, res: Response) => {
  try {
    // Deactivate all user's resumes
    await supabaseAdmin
      .from('resumes')
      .update({ is_active: false })
      .eq('user_id', req.userId!);

    // Activate selected
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .update({ is_active: true })
      .eq('id', req.params.id)
      .eq('user_id', req.userId!)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to set active resume', details: (err as Error).message });
  }
});

// DELETE /api/resumes/:id
resumesRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { error } = await supabaseAdmin
      .from('resumes')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.userId!);

    if (error) throw error;
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resume', details: (err as Error).message });
  }
});
