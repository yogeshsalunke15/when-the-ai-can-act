/** @file Starts mcp-tools and the api in-process on free ports for tests: real HTTP and MCP, mock model, no AWS. */
import { createDemoDataRepository } from '@actwise/shared/demo-data/repository';
import { loadDemoData } from '@actwise/shared/demo-data/load';
import { createServiceLogger } from '@actwise/shared/logging';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { createMcpServerApplication } from '../../../mcp-server/src/application.ts';
import { createAttachmentStore } from '../../../mcp-server/src/attachments/attachment-store.ts';
import { createSimulationLedger } from '../../../mcp-server/src/ledger/simulation-ledger.ts';
import { createApplication } from '../application.ts';
import { createApplicationServices, type ApplicationServiceOverrides } from '../application-services.ts';
import { readApplicationConfig } from '../config/application-config.ts';

const DEMO_DATA_DIRECTORY = path.resolve(import.meta.dirname, '../../../demo-data');
const TEST_ADMIN_TOKEN = 'test-admin-token-0123456789';
export const TEST_HOSTNAME = 'demo.localhost';

export interface TestStack {
  apiBaseUrl: string;
  stop(): Promise<void>;
}

export interface TestStackOptions {
  isVulnerableModeAllowed: boolean;
  overrides?: ApplicationServiceOverrides;
}

export async function startTestStack(options: TestStackOptions): Promise<TestStack> {
  const logger = createServiceLogger({ serviceName: 'test-stack', logLevel: 'fatal' });
  const mcpServer = await startMcpTools(logger);
  const applicationConfig = readApplicationConfig({
    ADMIN_TOKEN: TEST_ADMIN_TOKEN,
    APP_HOSTNAME: TEST_HOSTNAME,
    MCP_URL: `${readServerUrl(mcpServer)}/mcp`,
    DEMO_DATA_DIRECTORY,
    MODEL_PROVIDER: 'mock',
    ALLOW_VULNERABLE_MODE: String(options.isVulnerableModeAllowed),
  });
  const services = await createApplicationServices(applicationConfig, logger, options.overrides);
  const apiServer = await listenOnFreePort(createApplication(applicationConfig, services, logger));

  return {
    apiBaseUrl: readServerUrl(apiServer),
    async stop() {
      await Promise.all([closeServer(apiServer), closeServer(mcpServer)]);
    },
  };
}

async function startMcpTools(logger: ReturnType<typeof createServiceLogger>): Promise<Server> {
  const repository = createDemoDataRepository(await loadDemoData(DEMO_DATA_DIRECTORY));
  const toolContext = {
    repository,
    ledger: createSimulationLedger(),
    attachmentStore: createAttachmentStore(repository, DEMO_DATA_DIRECTORY),
  };
  return await listenOnFreePort(createMcpServerApplication(toolContext, TEST_ADMIN_TOKEN, logger));
}

async function listenOnFreePort(application: { listen: (port: number, host: string) => Server }): Promise<Server> {
  const server = application.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => {
    server.once('listening', resolve);
  });
  return server;
}

function readServerUrl(server: Server): string {
  return `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
}

async function closeServer(server: Server): Promise<void> {
  server.closeAllConnections();
  await new Promise<void>((resolve) => {
    server.close(() => {
      resolve();
    });
  });
}
