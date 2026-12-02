/** @file Turns the tools discovered over MCP into Bedrock tool specifications. */
import type { Tool, ToolInputSchema } from '@aws-sdk/client-bedrock-runtime';
import type { McpToolDescription } from '../mcp-client/mcp-tool-client.ts';

type JsonSchemaDocument = Extract<ToolInputSchema, { json: unknown }>['json'];

export function convertMcpToolsToBedrockTools(mcpTools: readonly McpToolDescription[]): Tool[] {
  return mcpTools.map((mcpTool) => {
    // Bedrock takes plain JSON Schema; the $schema marker is not needed.
    const inputSchema = Object.fromEntries(Object.entries(mcpTool.inputSchema).filter(([key]) => key !== '$schema'));
    return {
      toolSpec: {
        name: mcpTool.name,
        description: mcpTool.description,
        inputSchema: { json: inputSchema as JsonSchemaDocument },
      },
    };
  });
}
