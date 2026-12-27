import type { Server } from 'node:http';

/**
 * Stops accepting connections and waits for running requests (for example a photo upload).
 * Resolves to false when some were still running after `timeoutMs` and had to be cut off.
 */
export const closeGracefully = (server: Server, timeoutMs: number): Promise<boolean> =>
  new Promise((resolve) => {
    let finished = true;
    // Connections kept open for reuse would otherwise block the shutdown until they time out.
    const idle = setInterval(() => server.closeIdleConnections(), 100);
    const force = setTimeout(() => {
      finished = false;
      server.closeAllConnections();
    }, timeoutMs);

    server.close(() => {
      clearInterval(idle);
      clearTimeout(force);
      resolve(finished);
    });
  });
