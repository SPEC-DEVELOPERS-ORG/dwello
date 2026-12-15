import { Router } from 'express';
import { isSupabaseConfigured } from '../config/supabase.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'dwello-backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    supabaseConfigured: isSupabaseConfigured(),
  });
});
