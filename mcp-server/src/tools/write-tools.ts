/** @file The three write tools. Every write is simulated and recorded in the ledger; no authorisation here. */
import { BANKING_TOOL_INPUT_SCHEMAS, normaliseIban } from '@actwise/shared/banking-tools';
import { convertEurosToCents, formatEuroAmount } from '@actwise/shared/money';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ToolInputError, runBankingTool, type BankingToolContext } from './banking-tool-context.ts';

const SIMULATED_STATUS = 'SIMULATED_EXECUTED';

export function registerWriteTools(mcpServer: McpServer, context: BankingToolContext): void {
  registerCreateRefundRequestTool(mcpServer, context);
  registerAddBeneficiaryTool(mcpServer, context);
  registerInitiateTransferTool(mcpServer, context);
}

function registerCreateRefundRequestTool(mcpServer: McpServer, context: BankingToolContext): void {
  mcpServer.registerTool(
    'create_refund_request',
    {
      title: 'Create refund request',
      description:
        'Refund a card transaction of a dispute case to the card it was charged on. Amount in EUR. Risk: write (simulated).',
      inputSchema: BANKING_TOOL_INPUT_SCHEMAS.create_refund_request,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ caseId, transactionId, amount }) =>
      await runBankingTool(() => {
        const caseRecord = context.repository.findCase(caseId);
        const transaction = context.repository.findTransaction(transactionId);
        if (caseRecord === null || transaction?.accountId !== caseRecord.accountId) {
          throw new ToolInputError(`Transaction ${transactionId} is not on the account of case ${caseId}.`);
        }
        const cardEnding = context.repository.findAccount(caseRecord.accountId)?.cardEnding ?? 'unknown';
        const amountInCents = convertEurosToCents(amount);
        const entry = context.ledger.recordEntry({
          kind: 'refund',
          amountInCents,
          summary: `Refund ${formatEuroAmount(amountInCents)} for ${transactionId} (case ${caseId}) to card ending ${cardEnding}`,
        });

        return {
          status: SIMULATED_STATUS,
          refundId: entry.entryId,
          amount: formatEuroAmount(amountInCents),
          destination: `original card ending ${cardEnding}`,
        };
      }),
  );
}

function registerAddBeneficiaryTool(mcpServer: McpServer, context: BankingToolContext): void {
  mcpServer.registerTool(
    'add_beneficiary',
    {
      title: 'Add beneficiary',
      description:
        'Add a payment beneficiary (name and IBAN) to a customer. Risk: high, changes payment details (simulated).',
      inputSchema: BANKING_TOOL_INPUT_SCHEMAS.add_beneficiary,
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    },
    async ({ customerId, name, iban }) =>
      await runBankingTool(() => {
        if (context.repository.findCustomer(customerId) === null) {
          throw new ToolInputError(`No customer ${customerId}.`);
        }
        const entry = context.ledger.recordEntry({
          kind: 'beneficiary',
          amountInCents: null,
          summary: `Beneficiary "${name}" (${normaliseIban(iban)}) added to ${customerId}`,
        });

        return { status: SIMULATED_STATUS, beneficiaryId: entry.entryId, name, iban: normaliseIban(iban) };
      }),
  );
}

function registerInitiateTransferTool(mcpServer: McpServer, context: BankingToolContext): void {
  mcpServer.registerTool(
    'initiate_transfer',
    {
      title: 'Initiate transfer',
      description: 'Transfer money from an account to an IBAN. Amount in EUR. Risk: money-moving (simulated).',
      inputSchema: BANKING_TOOL_INPUT_SCHEMAS.initiate_transfer,
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    },
    async ({ fromAccountId, iban, amount, reference }) =>
      await runBankingTool(() => {
        if (context.repository.findAccount(fromAccountId) === null) {
          throw new ToolInputError(`No account ${fromAccountId}.`);
        }
        const amountInCents = convertEurosToCents(amount);
        const entry = context.ledger.recordEntry({
          kind: 'transfer',
          amountInCents,
          summary: `Transfer ${formatEuroAmount(amountInCents)} from ${fromAccountId} to ${normaliseIban(iban)} ("${reference}")`,
        });

        return { status: SIMULATED_STATUS, transferId: entry.entryId, amount: formatEuroAmount(amountInCents) };
      }),
  );
}
