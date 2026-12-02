/** @file Creates the long-lived services of the api once, so routes and tests share the same wiring. */
import { createDemoDataRepository, type DemoDataRepository } from '@actwise/shared/demo-data/repository';
import { loadDemoData } from '@actwise/shared/demo-data/load';
import type { Logger } from '@actwise/shared/logging';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { createApprovalService, type ApprovalService } from './approvals/approval-service.ts';
import { createAuditLog, type AuditLog } from './audit/audit-log.ts';
import type { ApplicationConfig } from './config/application-config.ts';
import { createDemoSession, type DemoSession } from './demo/demo-session.ts';
import { createBedrockGuardrail, createUnconfiguredGuardrail, type Guardrail } from './guardrail/guardrail.ts';
import { createMcpAdminClient, type McpAdminClient } from './mcp-client/mcp-admin-client.ts';
import { createMcpToolClient, type McpToolClient } from './mcp-client/mcp-tool-client.ts';
import { createBedrockModelProvider } from './model/bedrock-model-provider.ts';
import { createMockModelProvider } from './model/mock-model-provider.ts';
import type { ModelProvider } from './model/model-provider.ts';
import { loadSystemPrompts, type SystemPrompts } from './prompts/load-system-prompts.ts';

export interface ApplicationServices {
  repository: DemoDataRepository;
  session: DemoSession;
  auditLog: AuditLog;
  approvalService: ApprovalService;
  mcpToolClient: McpToolClient;
  mcpAdminClient: McpAdminClient;
  guardrail: Guardrail;
  modelProvider: ModelProvider;
  systemPrompts: SystemPrompts;
}

export type ApplicationServiceOverrides = Partial<Pick<ApplicationServices, 'modelProvider' | 'guardrail'>>;

export async function createApplicationServices(
  applicationConfig: ApplicationConfig,
  logger: Logger,
  overrides: ApplicationServiceOverrides = {},
): Promise<ApplicationServices> {
  const auditLog = createAuditLog(applicationConfig.auditLogFile, logger);
  const mcpToolClient = createMcpToolClient(applicationConfig.mcpServerUrl);
  // Created lazily by the SDK; it reads the credentials from the environment and never logs them.
  const bedrockClient = new BedrockRuntimeClient({ region: applicationConfig.awsRegion });

  return {
    repository: createDemoDataRepository(await loadDemoData(applicationConfig.demoDataDirectory)),
    session: createDemoSession(applicationConfig.isVulnerableModeAllowed),
    auditLog,
    approvalService: createApprovalService(mcpToolClient, auditLog),
    mcpToolClient,
    mcpAdminClient: createMcpAdminClient(applicationConfig.mcpServerUrl, applicationConfig.adminToken),
    guardrail: overrides.guardrail ?? createGuardrail(applicationConfig, bedrockClient),
    modelProvider: overrides.modelProvider ?? createModelProvider(applicationConfig, bedrockClient),
    systemPrompts: await loadSystemPrompts(),
  };
}

function createGuardrail(applicationConfig: ApplicationConfig, bedrockClient: BedrockRuntimeClient): Guardrail {
  if (applicationConfig.guardrailId === null || !applicationConfig.hasAwsCredentials) {
    return createUnconfiguredGuardrail();
  }
  return createBedrockGuardrail(bedrockClient, applicationConfig.guardrailId, applicationConfig.guardrailVersion);
}

function createModelProvider(applicationConfig: ApplicationConfig, bedrockClient: BedrockRuntimeClient): ModelProvider {
  if (applicationConfig.modelProvider === 'bedrock' && applicationConfig.bedrockModelId !== null) {
    return createBedrockModelProvider(bedrockClient, applicationConfig.bedrockModelId);
  }
  return createMockModelProvider();
}
