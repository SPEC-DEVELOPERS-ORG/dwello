import { findConfigProblems } from '../../config/checkConfig.js';
import { env } from '../../config/env.js';
import { DEMO_USERS } from './data.js';
import { removeDemo, seedDemo } from './demo.js';

/** npm run demo:seed / npm run demo:remove. Uses the Supabase project in backend/.env. */
const run = async () => {
  const problems = findConfigProblems();
  if (problems.length > 0) throw new Error(`${problems.join('\n')}\nFill in backend/.env first.`);
  console.log(`Supabase project: ${new URL(env.supabase.url).host}`);

  if (process.argv[2] === 'remove') {
    const { users, listings } = await removeDemo();
    console.log(`Removed ${users} demo users and ${listings} listings.`);
    return;
  }

  const password = process.env.DEMO_PASSWORD ?? '';
  if (password.length < 8) throw new Error('Set DEMO_PASSWORD in backend/.env (at least 8 characters).');
  const { users, listings } = await seedDemo(password);
  console.log(`Created ${users} demo users and ${listings} listings. Log in with DEMO_PASSWORD and:`);
  for (const { email, role } of Object.values(DEMO_USERS)) console.log(`  ${email} (${role})`);
};

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
