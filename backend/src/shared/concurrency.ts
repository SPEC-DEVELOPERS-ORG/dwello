import { AppError } from './errors/AppError.js';

/**
 * Limits how many async tasks run at the same time. Extra tasks wait in line (first come,
 * first served); when the line is full they fail immediately with 503 SERVER_BUSY.
 */
export const createLimiter = ({ maxRunning, maxWaiting }: { maxRunning: number; maxWaiting: number }) => {
  let running = 0;
  const waiting: (() => void)[] = [];

  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (running < maxRunning) {
      running++;
    } else {
      if (waiting.length >= maxWaiting) {
        throw new AppError(503, 'SERVER_BUSY', 'The server is busy, please try again in a moment');
      }
      await new Promise<void>((resolve) => waiting.push(resolve)); // the finished task hands over its slot
    }

    try {
      return await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
};
