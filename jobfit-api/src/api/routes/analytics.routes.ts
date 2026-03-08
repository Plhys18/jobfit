import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../middleware/auth.js';

export const analyticsRoutes = Router();

// GET /api/analytics/overview
analyticsRoutes.get('/overview', async (req: Request, res: Response) => {
  try {
    const { data: applications, error } = await supabaseAdmin
      .from('applications')
      .select('status, applied_at, last_updated')
      .eq('user_id', req.userId!);

    if (error) throw error;

    const total = applications?.length || 0;
    const byStatus: Record<string, number> = {};
    let totalResponseDays = 0;
    let responsesCount = 0;

    for (const app of applications || []) {
      byStatus[app.status] = (byStatus[app.status] || 0) + 1;

      if (app.applied_at && app.status !== 'applied' && app.status !== 'saved') {
        const applied = new Date(app.applied_at);
        const updated = new Date(app.last_updated);
        const days = Math.floor((updated.getTime() - applied.getTime()) / (1000 * 60 * 60 * 24));
        if (days > 0) {
          totalResponseDays += days;
          responsesCount++;
        }
      }
    }

    const interviews = (byStatus['phone_screen'] || 0) + (byStatus['interview'] || 0);
    const offers = byStatus['offer'] || 0;

    res.json({
      total_applications: total,
      applications_by_status: byStatus,
      avg_days_to_response: responsesCount > 0 ? Math.round(totalResponseDays / responsesCount) : 0,
      response_rate: total > 0 ? (total - (byStatus['applied'] || 0) - (byStatus['saved'] || 0)) / total : 0,
      interview_rate: total > 0 ? interviews / total : 0,
      offer_rate: total > 0 ? offers / total : 0,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics', details: (err as Error).message });
  }
});
