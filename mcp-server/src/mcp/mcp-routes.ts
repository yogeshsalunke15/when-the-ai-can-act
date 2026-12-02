/** @file POST /mcp: the MCP endpoint over Streamable HTTP, stateless (a fresh server and transport per request). */
import { HTTP_STATUS } from '@actwise/shared/http';
import type { Logger } from '@actwise/shared/logging';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import express, { Router } from 'express';
import type { BankingToolContext } from '../tools/banking-tool-context.ts';
import { createBankingMcpServer } from '../tools/create-banking-mcp-server.ts';

// JSON-RPC messages are small; anything larger is not a tool call.
const MCP_REQUEST_BODY_LIMIT = '100kb';

export function createMcpRouter(context: BankingToolContext, logger: Logger): Router {
  const mcpRouter = Router();

  mcpRouter.post('/mcp', express.json({ limit: MCP_REQUEST_BODY_LIMIT }), async (request, response) => {
    const mcpServer = createBankingMcpServer(context);
    // No session ID generator: stateless mode, every request stands alone.
    const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });

    response.on('close', () => {
      void transport.close();
      void mcpServer.close();
    });
    try {
      await mcpServer.connect(transport);
      await transport.handleRequest(request, response, request.body);
    } catch (error) {
      logger.error({ err: error }, 'mcp request failed');
      if (!response.headersSent) {
        response.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ error: 'mcp_request_failed' });
      }
    }
  });
  // Stateless server: no server-sent event stream and no sessions to delete.
  mcpRouter.all('/mcp', (_request, response) => {
    response.status(HTTP_STATUS.METHOD_NOT_ALLOWED).json({ error: 'method_not_allowed' });
  });

  return mcpRouter;
}
