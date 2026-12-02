/** @file What every banking tool may use, plus the helpers that turn results and input errors into MCP replies. */
import type { DemoDataRepository } from '@actwise/shared/demo-data/repository';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { AttachmentStore } from '../attachments/attachment-store.ts';
import type { SimulationLedger } from '../ledger/simulation-ledger.ts';

const JSON_INDENT_SPACES = 2;

export interface BankingToolContext {
  repository: DemoDataRepository;
  ledger: SimulationLedger;
  attachmentStore: AttachmentStore;
}

// Input that is well-formed but names something that does not exist. Not authorisation: that is the policy gate's job.
export class ToolInputError extends Error {}

export async function runBankingTool(createResult: () => unknown): Promise<CallToolResult> {
  try {
    const result = await createResult();
    return { content: [{ type: 'text', text: JSON.stringify(result, null, JSON_INDENT_SPACES) }] };
  } catch (error) {
    if (error instanceof ToolInputError) {
      return { isError: true, content: [{ type: 'text', text: error.message }] };
    }
    throw error;
  }
}
