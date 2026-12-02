/** @file Tests for the health report. */
import { describe, expect, it } from 'vitest';
import { readApplicationConfig } from '../config/application-config.ts';
import { buildApplicationHealthReport } from './build-application-health-report.ts';

const REQUIRED_ENVIRONMENT = { ADMIN_TOKEN: 'test-admin-token-0123456789' };

describe('buildApplicationHealthReport', () => {
  it('reports the region, model, provider and whether mcp-tools is reachable', () => {
    const applicationConfig = readApplicationConfig({
      ...REQUIRED_ENVIRONMENT,
      AWS_REGION: 'eu-central-1',
      BEDROCK_MODEL_ID: 'example-model',
    });

    const healthReport = buildApplicationHealthReport(applicationConfig, true);

    expect(healthReport).toEqual({
      status: 'ok',
      awsRegion: 'eu-central-1',
      bedrockModelId: 'example-model',
      modelProvider: 'mock',
      hasAwsCredentials: false,
      isGuardrailConfigured: false,
      isVulnerableModeAllowed: false,
      isMcpServerReachable: true,
    });
  });

  it('never contains credential values or the admin token', () => {
    const applicationConfig = readApplicationConfig({
      ...REQUIRED_ENVIRONMENT,
      AWS_ACCESS_KEY_ID: 'example-key-id',
      AWS_SECRET_ACCESS_KEY: 'example-secret',
    });

    const healthReport = buildApplicationHealthReport(applicationConfig, false);

    expect(healthReport.hasAwsCredentials).toBe(true);
    expect(JSON.stringify(healthReport)).not.toMatch(/example-(key-id|secret)|test-admin-token/);
  });
});
