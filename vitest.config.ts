/** @file Vitest configuration: runs every *.test.ts(x) file in the workspaces. */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{shared,api,mcp-server,web}/src/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
});
