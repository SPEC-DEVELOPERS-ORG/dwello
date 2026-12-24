import { expect, it } from 'vitest';
import { createLimiter } from '../src/shared/concurrency.js';

it('runs a limited number of tasks at once, queues some and refuses the rest', async () => {
  const limit = createLimiter({ maxRunning: 2, maxWaiting: 3 });
  let running = 0;
  let peak = 0;
  const started: number[] = [];
  const task = (n: number) => async () => {
    started.push(n);
    peak = Math.max(peak, ++running);
    await new Promise((resolve) => setTimeout(resolve, 5));
    running--;
    return n;
  };

  const results = await Promise.allSettled([1, 2, 3, 4, 5, 6].map((n) => limit(task(n))));
  expect(peak).toBe(2);
  expect(started).toEqual([1, 2, 3, 4, 5]);
  expect(results[5]).toMatchObject({ status: 'rejected', reason: { status: 503, code: 'SERVER_BUSY' } });
});

it('frees the slot when a task fails', async () => {
  const limit = createLimiter({ maxRunning: 1, maxWaiting: 1 });
  const failing = limit(async () => {
    throw new Error('boom');
  });
  const queued = limit(async () => 'ok');
  await expect(failing).rejects.toThrow('boom');
  await expect(queued).resolves.toBe('ok');
  await expect(limit(async () => 'again')).resolves.toBe('again');
});
