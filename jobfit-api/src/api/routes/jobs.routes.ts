import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../middleware/auth.js';

export const jobsRoutes = Router();

// GET /api/jobs - List user's saved jobs
jobsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .select('*')
      .eq('user_id', req.userId!)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch jobs', details: (err as Error).message });
  }
});

// GET /api/jobs/:id - Get single job
jobsRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.userId!)
      .single();

    if (error) throw error;
    if (!data) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch job', details: (err as Error).message });
  }
});

// POST /api/jobs - Create job listing
jobsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .insert({
        user_id: req.userId!,
        ...req.body,
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create job', details: (err as Error).message });
  }
});

// PUT /api/jobs/:id - Update job
jobsRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('jobs')
      .update(req.body)
      .eq('id', req.params.id)
      .eq('user_id', req.userId!)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update job', details: (err as Error).message });
  }
});

// DELETE /api/jobs/:id - Delete job
jobsRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { error } = await supabaseAdmin
      .from('jobs')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.userId!);

    if (error) throw error;
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete job', details: (err as Error).message });
  }
});
