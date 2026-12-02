/** @file Stops an HTTP server cleanly when the container receives SIGTERM or SIGINT. */
import type { Server } from 'node:http';
import type { Logger } from '../logging/create-service-logger.ts';

// Docker sends SIGKILL 10 seconds after SIGTERM; finish well before that.
const SHUTDOWN_TIMEOUT_MILLISECONDS = 8000;

const SHUTDOWN_SIGNALS = ['SIGTERM', 'SIGINT'] as const;

export function registerGracefulShutdown(httpServer: Server, logger: Logger): void {
  for (const shutdownSignal of SHUTDOWN_SIGNALS) {
    process.once(shutdownSignal, () => {
      void shutDownHttpServer(httpServer, logger, shutdownSignal);
    });
  }
}

async function shutDownHttpServer(httpServer: Server, logger: Logger, shutdownSignal: string): Promise<void> {
  const forcedExitTimer = setTimeout(() => {
    logger.error({ shutdownSignal }, 'shutdown timed out, exiting');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MILLISECONDS);
  forcedExitTimer.unref();

  logger.info({ shutdownSignal }, 'shutting down');
  await closeHttpServer(httpServer);
  logger.info('shutdown complete');
  process.exit(0);
}

async function closeHttpServer(httpServer: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    httpServer.close((closeError) => {
      if (closeError) {
        reject(closeError);
        return;
      }
      resolve();
    });
  });
}
