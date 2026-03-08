import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../middleware/auth.js';

export const applicationsRoutes = Router();

// GET /api/applications
applicationsRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('applications')
      .select('*, job:jobs(*), events:application_events(*)')
      .eq('user_id', req.userId!)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch applications', details: (err as Error).message });
  }
});

// GET /api/applications/:id
applicationsRoutes.get('/:id', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('applications')
      .select('*, job:jobs(*), events:application_events(*)')
      .eq('id', req.params.id)
      .eq('user_id', req.userId!)
      .single();

    if (error) throw error;
    if (!data) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch application', details: (err as Error).message });
  }
});

// POST /api/applications
applicationsRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('applications')
      .insert({
        user_id: req.userId!,
        ...req.body,
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create application', details: (err as Error).message });
  }
});

// PUT /api/applications/:id
applicationsRoutes.put('/:id', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('applications')
      .update({ ...req.body, last_updated: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('user_id', req.userId!)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update application', details: (err as Error).message });
  }
});

// DELETE /api/applications/:id
applicationsRoutes.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { error } = await supabaseAdmin
      .from('applications')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.userId!);

    if (error) throw error;
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete application', details: (err as Error).message });
  }
});

// POST /api/applications/:id/events - Add timeline event
applicationsRoutes.post('/:id/events', async (req: Request, res: Response) => {
  try {
    // Verify ownership
    const { data: app } = await supabaseAdmin
      .from('applications')
      .select('id')
      .eq('id', req.params.id)
      .eq('user_id', req.userId!)
      .single();

    if (!app) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('application_events')
      .insert({
        application_id: req.params.id,
        ...req.body,
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create event', details: (err as Error).message });
  }
});
