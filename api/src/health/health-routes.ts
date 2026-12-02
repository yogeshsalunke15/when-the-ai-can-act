/** @file GET /api/health: the status the UI and the container health check read. */
import { HTTP_STATUS } from '@actwise/shared/http';
import { Router } from 'express';
import type { ApplicationConfig } from '../config/application-config.ts';
import { buildApplicationHealthReport } from './build-application-health-report.ts';
import { checkMcpServerHealth } from './check-mcp-server-health.ts';

export function createHealthRouter(applicationConfig: ApplicationConfig): Router {
  const healthRouter = Router();

  healthRouter.get('/api/health', async (_request, response) => {
    const isMcpServerReachable = await checkMcpServerHealth(applicationConfig.mcpServerUrl);
    response.status(HTTP_STATUS.OK).json(buildApplicationHealthReport(applicationConfig, isMcpServerReachable));
  });

  return healthRouter;
}
