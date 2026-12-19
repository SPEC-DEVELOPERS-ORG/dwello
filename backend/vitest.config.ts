import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Tests must never reach a real Supabase project, even if backend/.env has real keys.
    // (dotenv does not override variables that are already set.)
    env: {
      NODE_ENV: 'test',
      SUPABASE_URL: '',
      SUPABASE_ANON_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
    },
  },
});
