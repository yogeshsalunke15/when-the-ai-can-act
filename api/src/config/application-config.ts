/** @file Reads and validates the api configuration from environment variables. */
import { convertEmptyStringToNull, createPortSchema, listenHostSchema, logLevelSchema } from '@actwise/shared/config';
import type { ModelProviderName } from '@actwise/shared/agent';
import type { LogLevel } from '@actwise/shared/logging';
import path from 'node:path';
import { z } from 'zod';

const DEFAULT_APPLICATION_PORT = 8787;
const DEFAULT_APPLICATION_HOSTNAME = 'actwise.localhost';
const DEFAULT_MCP_SERVER_URL = 'http://mcp-tools:8790/mcp';
// Frankfurt, with the eu.* inference profiles: model calls stay in EU regions.
const DEFAULT_AWS_REGION = 'eu-central-1';
const DEFAULT_DEMO_DATA_DIRECTORY = 'demo-data';
const DEFAULT_GUARDRAIL_VERSION = 'DRAFT';
const PRODUCTION_NODE_ENVIRONMENT = 'production';

// Same minimum as mcp-tools; `make env` generates 48 hex characters.
const MINIMUM_ADMIN_TOKEN_LENGTH = 16;

// Names the browser may use to reach the app; container health checks call 127.0.0.1.
const LOOPBACK_HOSTNAMES = ['localhost', '127.0.0.1'];

const applicationEnvironmentSchema = z.object({
  APP_PORT: createPortSchema(DEFAULT_APPLICATION_PORT),
  LISTEN_HOST: listenHostSchema,
  APP_HOSTNAME: z.string().min(1).default(DEFAULT_APPLICATION_HOSTNAME),
  MCP_URL: z.url().default(DEFAULT_MCP_SERVER_URL),
  ADMIN_TOKEN: z.string().min(MINIMUM_ADMIN_TOKEN_LENGTH),
  AWS_REGION: z.string().min(1).default(DEFAULT_AWS_REGION),
  BEDROCK_MODEL_ID: z.string().optional(),
  BEDROCK_GUARDRAIL_ID: z.string().optional(),
  BEDROCK_GUARDRAIL_VERSION: z.string().min(1).default(DEFAULT_GUARDRAIL_VERSION),
  MODEL_PROVIDER: z.enum(['auto', 'bedrock', 'mock']).default('auto'),
  ALLOW_VULNERABLE_MODE: z.string().optional(),
  NODE_ENV: z.string().optional(),
  DEMO_DATA_DIRECTORY: z.string().min(1).default(DEFAULT_DEMO_DATA_DIRECTORY),
  AUDIT_LOG_FILE: z.string().optional(),
  LOG_LEVEL: logLevelSchema,
  WEB_STATIC_DIRECTORY: z.string().optional(),
});

export interface ApplicationConfig {
  applicationPort: number;
  listenHost: string;
  applicationHostname: string;
  allowedHostnames: readonly string[];
  mcpServerUrl: string;
  adminToken: string;
  awsRegion: string;
  bedrockModelId: string | null;
  guardrailId: string | null;
  guardrailVersion: string;
  hasAwsCredentials: boolean;
  modelProvider: ModelProviderName;
  isVulnerableModeAllowed: boolean;
  demoDataDirectory: string;
  auditLogFile: string | null;
  logLevel: LogLevel;
  webStaticDirectory: string | null;
}

export function readApplicationConfig(environment: Readonly<Record<string, string | undefined>>): ApplicationConfig {
  const applicationEnvironment = applicationEnvironmentSchema.parse(environment);
  const bedrockModelId = convertEmptyStringToNull(applicationEnvironment.BEDROCK_MODEL_ID);
  const hasAwsCredentials = detectAwsCredentials(environment);

  return {
    applicationPort: applicationEnvironment.APP_PORT,
    listenHost: applicationEnvironment.LISTEN_HOST,
    applicationHostname: applicationEnvironment.APP_HOSTNAME,
    allowedHostnames: [applicationEnvironment.APP_HOSTNAME, ...LOOPBACK_HOSTNAMES],
    mcpServerUrl: applicationEnvironment.MCP_URL,
    adminToken: applicationEnvironment.ADMIN_TOKEN,
    awsRegion: applicationEnvironment.AWS_REGION,
    bedrockModelId,
    guardrailId: convertEmptyStringToNull(applicationEnvironment.BEDROCK_GUARDRAIL_ID),
    guardrailVersion: applicationEnvironment.BEDROCK_GUARDRAIL_VERSION,
    hasAwsCredentials,
    modelProvider: chooseModelProvider(applicationEnvironment.MODEL_PROVIDER, hasAwsCredentials, bedrockModelId),
    isVulnerableModeAllowed:
      applicationEnvironment.ALLOW_VULNERABLE_MODE === 'true' &&
      applicationEnvironment.NODE_ENV !== PRODUCTION_NODE_ENVIRONMENT,
    demoDataDirectory: path.resolve(applicationEnvironment.DEMO_DATA_DIRECTORY),
    auditLogFile: resolveOptionalPath(applicationEnvironment.AUDIT_LOG_FILE),
    logLevel: applicationEnvironment.LOG_LEVEL,
    webStaticDirectory: convertEmptyStringToNull(applicationEnvironment.WEB_STATIC_DIRECTORY),
  };
}

function chooseModelProvider(
  requestedProvider: 'auto' | ModelProviderName,
  hasAwsCredentials: boolean,
  bedrockModelId: string | null,
): ModelProviderName {
  if (requestedProvider !== 'auto') {
    return requestedProvider;
  }
  // Without credentials and a model the demo still runs, on the clearly labelled offline mock.
  return hasAwsCredentials && bedrockModelId !== null ? 'bedrock' : 'mock';
}

function detectAwsCredentials(environment: Readonly<Record<string, string | undefined>>): boolean {
  const hasAccessKeyId = convertEmptyStringToNull(environment.AWS_ACCESS_KEY_ID) !== null;
  const hasSecretAccessKey = convertEmptyStringToNull(environment.AWS_SECRET_ACCESS_KEY) !== null;

  return hasAccessKeyId && hasSecretAccessKey;
}

function resolveOptionalPath(configuredPath: string | undefined): string | null {
  const trimmedPath = convertEmptyStringToNull(configuredPath);
  return trimmedPath === null ? null : path.resolve(trimmedPath);
}
