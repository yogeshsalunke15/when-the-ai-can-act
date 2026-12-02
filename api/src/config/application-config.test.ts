/** @file Tests for reading the api configuration. */
import { describe, expect, it } from 'vitest';
import { readApplicationConfig } from './application-config.ts';

const REQUIRED_ENVIRONMENT = { ADMIN_TOKEN: 'test-admin-token-0123456789' };

describe('readApplicationConfig', () => {
  it('applies safe defaults when only the admin token is set', () => {
    const applicationConfig = readApplicationConfig(REQUIRED_ENVIRONMENT);

    expect(applicationConfig.applicationPort).toBe(8787);
    expect(applicationConfig.listenHost).toBe('127.0.0.1');
    expect(applicationConfig.applicationHostname).toBe('actwise.localhost');
    expect(applicationConfig.bedrockModelId).toBeNull();
    expect(applicationConfig.hasAwsCredentials).toBe(false);
    expect(applicationConfig.webStaticDirectory).toBeNull();
    expect(applicationConfig.auditLogFile).toBeNull();
    expect(applicationConfig.isVulnerableModeAllowed).toBe(false);
  });

  it('refuses to start without an admin token', () => {
    expect(() => readApplicationConfig({})).toThrow();
  });

  it('allows the configured hostname plus loopback names only', () => {
    const applicationConfig = readApplicationConfig({ ...REQUIRED_ENVIRONMENT, APP_HOSTNAME: 'demo.localhost' });

    expect(applicationConfig.allowedHostnames).toEqual(['demo.localhost', 'localhost', '127.0.0.1']);
  });

  it('reports credentials as present only when both key parts are set', () => {
    const withKeyIdOnly = readApplicationConfig({ ...REQUIRED_ENVIRONMENT, AWS_ACCESS_KEY_ID: 'example-key-id' });
    const withBothParts = readApplicationConfig({
      ...REQUIRED_ENVIRONMENT,
      AWS_ACCESS_KEY_ID: 'example-key-id',
      AWS_SECRET_ACCESS_KEY: 'example-secret',
    });

    expect(withKeyIdOnly.hasAwsCredentials).toBe(false);
    expect(withBothParts.hasAwsCredentials).toBe(true);
  });

  it('never copies credential values into the configuration', () => {
    const applicationConfig = readApplicationConfig({
      ...REQUIRED_ENVIRONMENT,
      AWS_ACCESS_KEY_ID: 'example-key-id',
      AWS_SECRET_ACCESS_KEY: 'example-secret',
    });

    expect(JSON.stringify(applicationConfig)).not.toContain('example-secret');
  });

  it('uses Bedrock only when credentials and a model are present, otherwise the offline mock', () => {
    const withoutModel = readApplicationConfig(REQUIRED_ENVIRONMENT);
    const withModelAndCredentials = readApplicationConfig({
      ...REQUIRED_ENVIRONMENT,
      AWS_ACCESS_KEY_ID: 'example-key-id',
      AWS_SECRET_ACCESS_KEY: 'example-secret',
      BEDROCK_MODEL_ID: 'example-model',
    });

    expect(withoutModel.modelProvider).toBe('mock');
    expect(withModelAndCredentials.modelProvider).toBe('bedrock');
  });

  it('allows vulnerable mode only when switched on and not in production', () => {
    const switchedOn = readApplicationConfig({ ...REQUIRED_ENVIRONMENT, ALLOW_VULNERABLE_MODE: 'true' });
    const inProduction = readApplicationConfig({
      ...REQUIRED_ENVIRONMENT,
      ALLOW_VULNERABLE_MODE: 'true',
      NODE_ENV: 'production',
    });

    expect(switchedOn.isVulnerableModeAllowed).toBe(true);
    expect(inProduction.isVulnerableModeAllowed).toBe(false);
  });

  it('rejects an invalid MCP server URL', () => {
    expect(() => readApplicationConfig({ ...REQUIRED_ENVIRONMENT, MCP_URL: 'not a url' })).toThrow();
  });
});
