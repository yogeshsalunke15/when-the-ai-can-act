/** @file MCP client for the agent loop: discovers the tools and calls them over Streamable HTTP. */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const MCP_CLIENT_NAME = 'actwise-api';
const MCP_CLIENT_VERSION = '0.1.0';

// A simulated tool answers in milliseconds; anything slower means mcp-tools is in trouble.
const TOOL_CALL_TIMEOUT_MILLISECONDS = 5000;

export interface McpToolDescription {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpToolCallResult {
  isError: boolean;
  text: string;
}

export interface McpToolClient {
  listTools(): Promise<McpToolDescription[]>;
  callTool(toolName: string, toolInput: Record<string, unknown>): Promise<McpToolCallResult>;
}

export function createMcpToolClient(mcpServerUrl: string): McpToolClient {
  let cachedTools: McpToolDescription[] | null = null;

  return {
    async listTools() {
      cachedTools ??= await withMcpClient(mcpServerUrl, async (mcpClient) => {
        const { tools } = await mcpClient.listTools();
        return tools.map((tool) => ({
          name: tool.name,
          description: tool.description ?? '',
          inputSchema: tool.inputSchema,
        }));
      });
      return cachedTools;
    },
    async callTool(toolName, toolInput) {
      return await withMcpClient(mcpServerUrl, async (mcpClient) => {
        const result = await mcpClient.callTool({ name: toolName, arguments: toolInput }, undefined, {
          timeout: TOOL_CALL_TIMEOUT_MILLISECONDS,
        });
        return { isError: result.isError === true, text: readTextContent(result.content) };
      });
    },
  };
}

// mcp-tools is stateless, so one short-lived connection per call keeps the client free of reconnect logic.
async function withMcpClient<Result>(
  mcpServerUrl: string,
  useClient: (mcpClient: Client) => Promise<Result>,
): Promise<Result> {
  const mcpClient = new Client({ name: MCP_CLIENT_NAME, version: MCP_CLIENT_VERSION });

  await mcpClient.connect(new StreamableHTTPClientTransport(new URL(mcpServerUrl)));
  try {
    return await useClient(mcpClient);
  } finally {
    await mcpClient.close();
  }
}

function readTextContent(content: unknown): string {
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .filter((block): block is { type: 'text'; text: string } => isTextBlock(block))
    .map((block) => block.text)
    .join('\n');
}

function isTextBlock(block: unknown): boolean {
  return (
    typeof block === 'object' &&
    block !== null &&
    'type' in block &&
    block.type === 'text' &&
    'text' in block &&
    typeof block.text === 'string'
  );
}
