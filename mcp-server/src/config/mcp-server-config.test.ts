/** @file Tests for reading the MCP server configuration. */
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readMcpServerConfig } from './mcp-server-config.ts';

const TEST_ADMIN_TOKEN = 'test-admin-token-0123456789';

describe('readMcpServerConfig', () => {
  it('applies safe defaults when only the admin token is set', () => {
    expect(readMcpServerConfig({ ADMIN_TOKEN: TEST_ADMIN_TOKEN })).toEqual({
      mcpServerPort: 8790,
      listenHost: '127.0.0.1',
      logLevel: 'info',
      adminToken: TEST_ADMIN_TOKEN,
      demoDataDirectory: path.resolve('demo-data'),
    });
  });

  it('refuses to start without an admin token', () => {
    expect(() => readMcpServerConfig({})).toThrow();
  });

  it('rejects a short admin token', () => {
    expect(() => readMcpServerConfig({ ADMIN_TOKEN: 'short' })).toThrow();
  });

  it('rejects an unknown log level', () => {
    expect(() => readMcpServerConfig({ ADMIN_TOKEN: TEST_ADMIN_TOKEN, LOG_LEVEL: 'verbose' })).toThrow();
  });
});
