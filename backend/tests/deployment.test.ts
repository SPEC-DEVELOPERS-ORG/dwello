import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { findConfigProblems } from '../src/config/checkConfig.js';
import { CreatePropertyBodySchema } from '../src/modules/properties/properties.schemas.js';
import { DEMO_LISTINGS } from '../src/scripts/demo/data.js';
import { drawPictures } from '../src/scripts/demo/pictures.js';
import { closeGracefully } from '../src/shared/shutdown.js';

const good = { url: 'https://abc.supabase.co', anonKey: 'sb_publishable_x', serviceRoleKey: 'sb_secret_x' };

describe('configuration check', () => {
  it('accepts a complete configuration', () => expect(findConfigProblems(good)).toEqual([]));

  it('names everything that is missing', () => {
    expect(findConfigProblems({ url: '', anonKey: '', serviceRoleKey: '' })).toHaveLength(3);
  });

  it.each([
    [{ ...good, url: 'abc.supabase.co' }, 'SUPABASE_URL'],
    [{ ...good, url: 'https://abc.supabase.co/rest/v1' }, 'SUPABASE_URL'],
    [{ ...good, serviceRoleKey: 'sb_publishable_y' }, 'public key'],
    [{ ...good, anonKey: 'same', serviceRoleKey: 'same' }, 'public key'],
  ])('finds a wrong value without repeating it (%#)', (config, expected) => {
    const [problem, ...others] = findConfigProblems(config);
    expect(problem).toContain(expected);
    expect(others).toEqual([]);
    expect(problem).not.toMatch(/publishable_y|same|rest/);
  });
});

describe('graceful shutdown', () => {
  const listen = async (handler: RequestListener) => {
    const server = createServer(handler).listen(0);
    server.keepAliveTimeout = 120_000;
    await once(server, 'listening');
    return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
  };

  it('finishes a running request and refuses new ones', async () => {
    const { server, url } = await listen((_req, res) => void setTimeout(() => res.end('done'), 300));
    const arrived = once(server, 'request');
    const running = fetch(url).then((res) => res.text());
    await arrived;
    const closed = closeGracefully(server, 5000);
    await expect(fetch(url)).rejects.toThrow();
    expect(await running).toBe('done');
    expect(await closed).toBe(true); // also with the 120 s keep-alive connection still open
  });

  it('cuts off a request that never ends', async () => {
    const { server, url } = await listen(() => {});
    const arrived = once(server, 'request');
    const running = fetch(url).catch(() => 'cut off');
    await arrived;
    expect(await closeGracefully(server, 200)).toBe(false);
    expect(await running).toBe('cut off');
  });
});

describe('starting in production', () => {
  const start = (env: Record<string, string>) => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
      env: { ...process.env, NODE_ENV: 'production', PORT: '45871', CORS_ORIGINS: '', ...env },
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    return { child, output: () => output };
  };

  it('refuses to start without the Supabase settings', async () => {
    const { child, output } = start({ SUPABASE_URL: '', SUPABASE_ANON_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '' });
    const [code] = await once(child, 'exit');
    expect(code).toBe(1);
    expect(output()).toContain('SUPABASE_SERVICE_ROLE_KEY is missing');
    expect(output()).not.toContain('listening');
  }, 30_000);

  // Windows has no SIGTERM: the process would just be killed.
  it.skipIf(process.platform === 'win32')('stops cleanly on SIGTERM', async () => {
    const { child, output } = start({
      SUPABASE_URL: good.url, SUPABASE_ANON_KEY: good.anonKey, SUPABASE_SERVICE_ROLE_KEY: good.serviceRoleKey,
    });
    await expect.poll(output, { timeout: 20_000 }).toContain('listening');
    child.kill('SIGTERM');
    const [code] = await once(child, 'exit');
    expect(code).toBe(0);
    expect(output()).toContain('Server stopped');
  }, 30_000);
});

describe('demo data', () => {
  it('follows the same rules as listings sent to the API', () => {
    for (const { owner: _owner, city: _city, status: _status, ...body } of DEMO_LISTINGS) {
      expect(CreatePropertyBodySchema.safeParse({ ...body, cityId: 1 }).error).toBeUndefined();
      expect(body.description).toContain('not a real house');
    }
  });

  it('draws two pictures per listing', async () => {
    const pictures = await drawPictures(1);
    const sizes = await Promise.all(pictures.map(async (picture) => (await sharp(picture).metadata()).width));
    expect(sizes).toEqual([1200, 1200]);
  });
});
