import { isSupabaseConfigured } from '../../config/supabase.js';
import type { HealthResponse } from './health.schemas.js';

export const getHealthStatus = (): HealthResponse => ({
  status: 'ok',
  service: 'dwello-backend',
  version: 'v1',
  uptime: process.uptime(),
  timestamp: new Date().toISOString(),
  supabaseConfigured: isSupabaseConfigured(),
});
