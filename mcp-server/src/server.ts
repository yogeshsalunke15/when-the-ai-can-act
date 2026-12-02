/** @file Entry point of the MCP server: loads the fixtures, starts the HTTP server and stops it cleanly. */
import { createDemoDataRepository } from '@actwise/shared/demo-data/repository';
import { loadDemoData } from '@actwise/shared/demo-data/load';
import { createServiceLogger } from '@actwise/shared/logging';
import { registerGracefulShutdown } from '@actwise/shared/process';
import { createMcpServerApplication } from './application.ts';
import { createAttachmentStore } from './attachments/attachment-store.ts';
import { readMcpServerConfig } from './config/mcp-server-config.ts';
import { createSimulationLedger } from './ledger/simulation-ledger.ts';

const SERVICE_NAME = 'mcp-tools';

const mcpServerConfig = readMcpServerConfig(process.env);
const logger = createServiceLogger({ serviceName: SERVICE_NAME, logLevel: mcpServerConfig.logLevel });
const repository = createDemoDataRepository(await loadDemoData(mcpServerConfig.demoDataDirectory));
const toolContext = {
  repository,
  ledger: createSimulationLedger(),
  attachmentStore: createAttachmentStore(repository, mcpServerConfig.demoDataDirectory),
};
const application = createMcpServerApplication(toolContext, mcpServerConfig.adminToken, logger);

const httpServer = application.listen(mcpServerConfig.mcpServerPort, mcpServerConfig.listenHost, () => {
  logger.info(
    { listenHost: mcpServerConfig.listenHost, mcpServerPort: mcpServerConfig.mcpServerPort },
    'mcp-tools listening',
  );
});

registerGracefulShutdown(httpServer, logger);
