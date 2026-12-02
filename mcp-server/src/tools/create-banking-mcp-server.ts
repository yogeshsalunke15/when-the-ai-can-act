/** @file Builds an MCP server instance with the six banking tools registered. */
import { BANKING_TOOL_NAMES } from '@actwise/shared/banking-tools';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { BankingToolContext } from './banking-tool-context.ts';
import { registerReadTools } from './read-tools.ts';
import { registerWriteTools } from './write-tools.ts';

const MCP_SERVER_NAME = 'actwise-banking-tools';
const MCP_SERVER_VERSION = '0.1.0';

export const REGISTERED_TOOL_COUNT = BANKING_TOOL_NAMES.length;

export function createBankingMcpServer(context: BankingToolContext): McpServer {
  const mcpServer = new McpServer({ name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION });

  registerReadTools(mcpServer, context);
  registerWriteTools(mcpServer, context);

  return mcpServer;
}
