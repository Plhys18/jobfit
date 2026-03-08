import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { authMiddleware } from './middleware/auth.js';
import { aiRoutes } from './api/routes/ai.routes.js';
import { applicationsRoutes } from './api/routes/applications.routes.js';
import { jobsRoutes } from './api/routes/jobs.routes.js';
import { resumesRoutes } from './api/routes/resumes.routes.js';
import { analyticsRoutes } from './api/routes/analytics.routes.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? 'https://jobfit.app'
    : ['http://localhost:5173', 'chrome-extension://*'],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Protected routes
app.use('/api/ai', authMiddleware, aiRoutes);
app.use('/api/applications', authMiddleware, applicationsRoutes);
app.use('/api/jobs', authMiddleware, jobsRoutes);
app.use('/api/resumes', authMiddleware, resumesRoutes);
app.use('/api/analytics', authMiddleware, analyticsRoutes);

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 JobFit API running on http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health`);
});

export default app;
