/** @file Assembles the MCP server Express app: health check, MCP endpoint and admin endpoints. */
import { HTTP_STATUS } from '@actwise/shared/http';
import { createUnexpectedErrorHandler, handleUnknownRoute } from '@actwise/shared/http-handlers';
import type { Logger } from '@actwise/shared/logging';
import express, { type Express } from 'express';
import { createAdminRouter } from './admin/admin-routes.ts';
import { createMcpRouter } from './mcp/mcp-routes.ts';
import type { BankingToolContext } from './tools/banking-tool-context.ts';
import { REGISTERED_TOOL_COUNT } from './tools/create-banking-mcp-server.ts';

export function createMcpServerApplication(context: BankingToolContext, adminToken: string, logger: Logger): Express {
  const application = express();

  application.disable('x-powered-by');
  application.get('/health', (_request, response) => {
    response.status(HTTP_STATUS.OK).json({ status: 'ok', registeredToolCount: REGISTERED_TOOL_COUNT });
  });
  application.use(createMcpRouter(context, logger));
  application.use(createAdminRouter(context, adminToken));
  application.use(handleUnknownRoute);
  application.use(createUnexpectedErrorHandler(logger));

  return application;
}
