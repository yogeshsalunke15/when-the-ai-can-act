/** @file GET /api/audit (decisions) and GET /api/ledger (simulated money movements from mcp-tools). */
import { HTTP_STATUS } from '@actwise/shared/http';
import { Router } from 'express';
import type { ApplicationServices } from '../application-services.ts';

export function createAuditRouter(services: ApplicationServices): Router {
  const auditRouter = Router();

  auditRouter.get('/api/audit', (_request, response) => {
    response.status(HTTP_STATUS.OK).json(services.auditLog.listEvents());
  });
  auditRouter.get('/api/ledger', async (_request, response) => {
    response.status(HTTP_STATUS.OK).json(await services.mcpAdminClient.listLedgerEntries());
  });

  return auditRouter;
}
