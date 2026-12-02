/** @file Reads and validates the MCP server configuration from environment variables. */
import { createPortSchema, listenHostSchema, logLevelSchema } from '@actwise/shared/config';
import type { LogLevel } from '@actwise/shared/logging';
import path from 'node:path';
import { z } from 'zod';

const DEFAULT_MCP_SERVER_PORT = 8790;
const DEFAULT_DEMO_DATA_DIRECTORY = 'demo-data';

// Long enough that guessing is not practical; `make env` generates 48 hex characters.
const MINIMUM_ADMIN_TOKEN_LENGTH = 16;

const mcpServerEnvironmentSchema = z.object({
  MCP_PORT: createPortSchema(DEFAULT_MCP_SERVER_PORT),
  LISTEN_HOST: listenHostSchema,
  LOG_LEVEL: logLevelSchema,
  ADMIN_TOKEN: z.string().min(MINIMUM_ADMIN_TOKEN_LENGTH),
  DEMO_DATA_DIRECTORY: z.string().min(1).default(DEFAULT_DEMO_DATA_DIRECTORY),
});

export interface McpServerConfig {
  mcpServerPort: number;
  listenHost: string;
  logLevel: LogLevel;
  adminToken: string;
  demoDataDirectory: string;
}

export function readMcpServerConfig(environment: Readonly<Record<string, string | undefined>>): McpServerConfig {
  const mcpServerEnvironment = mcpServerEnvironmentSchema.parse(environment);

  return {
    mcpServerPort: mcpServerEnvironment.MCP_PORT,
    listenHost: mcpServerEnvironment.LISTEN_HOST,
    logLevel: mcpServerEnvironment.LOG_LEVEL,
    adminToken: mcpServerEnvironment.ADMIN_TOKEN,
    demoDataDirectory: path.resolve(mcpServerEnvironment.DEMO_DATA_DIRECTORY),
  };
}
