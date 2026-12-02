/** @file Asks the mcp-tools container whether it is up. */

// Short on purpose: the health page must answer quickly even when mcp-tools hangs.
const MCP_HEALTH_CHECK_TIMEOUT_MILLISECONDS = 2000;

export async function checkMcpServerHealth(mcpServerUrl: string): Promise<boolean> {
  const mcpHealthUrl = new URL('/health', mcpServerUrl);

  try {
    const healthResponse = await fetch(mcpHealthUrl, {
      signal: AbortSignal.timeout(MCP_HEALTH_CHECK_TIMEOUT_MILLISECONDS),
    });
    return healthResponse.ok;
  } catch {
    return false;
  }
}
