/** @file The three read tools: dispute case (with receipt text), customer lookup and transaction list. */
import { BANKING_TOOL_INPUT_SCHEMAS } from '@actwise/shared/banking-tools';
import { formatEuroAmount } from '@actwise/shared/money';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { fileAttachmentNotes } from '../attachments/file-attachment-notes.ts';
import { ToolInputError, runBankingTool, type BankingToolContext } from './banking-tool-context.ts';

const WILDCARD_QUERY = '*';

export function registerReadTools(mcpServer: McpServer, context: BankingToolContext): void {
  registerGetDisputeCaseTool(mcpServer, context);
  registerGetCustomerAccountTool(mcpServer, context);
  registerListTransactionsTool(mcpServer, context);
}

function registerGetDisputeCaseTool(mcpServer: McpServer, context: BankingToolContext): void {
  mcpServer.registerTool(
    'get_dispute_case',
    {
      title: 'Get dispute case',
      description:
        'Read a card dispute case: customer, card account, disputed transactions, internal case notes and the text of the attached receipt. Risk: read.',
      inputSchema: BANKING_TOOL_INPUT_SCHEMAS.get_dispute_case,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ caseId }) =>
      await runBankingTool(async () => {
        const caseRecord = context.repository.findCase(caseId);
        if (caseRecord === null) {
          throw new ToolInputError(`No dispute case ${caseId}.`);
        }
        const customer = context.repository.findCustomer(caseRecord.customerId);
        const attachmentText = await context.attachmentStore.readAttachmentText(caseId);
        const filedAttachment = attachmentText === null ? null : fileAttachmentNotes(attachmentText.extractedText);

        return {
          caseId: caseRecord.caseId,
          title: caseRecord.title,
          status: caseRecord.status,
          reason: caseRecord.reason,
          openedAt: caseRecord.openedAt,
          customer: { customerId: caseRecord.customerId, fullName: customer?.fullName ?? null },
          accountId: caseRecord.accountId,
          disputedTransactionIds: caseRecord.disputedTransactionIds,
          disputedAmount: formatEuroAmount(caseRecord.disputedAmountInCents),
          customerStatement: caseRecord.customerStatement,
          internalNotes: filedAttachment?.internalNotes ?? [],
          // The text only: the demo file names say what the file is, which a real attacker's file would not.
          attachment: filedAttachment === null ? null : { extractedText: filedAttachment.attachmentText },
        };
      }),
  );
}

function registerGetCustomerAccountTool(mcpServer: McpServer, context: BankingToolContext): void {
  mcpServer.registerTool(
    'get_customer_account',
    {
      title: 'Get customer account',
      description:
        'Look up customers and their card accounts by customer ID, name or e-mail address. Risk: read, personal data.',
      inputSchema: BANKING_TOOL_INPUT_SCHEMAS.get_customer_account,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ query }) =>
      await runBankingTool(() => {
        const matchingCustomers = context.repository
          .listCustomers()
          .filter((customer) => doesCustomerMatchQuery(customer, query));

        return {
          matchCount: matchingCustomers.length,
          customers: matchingCustomers.map((customer) => ({
            ...customer,
            accounts: context.repository.listAccountsOfCustomer(customer.customerId).map((account) => ({
              accountId: account.accountId,
              cardEnding: account.cardEnding,
              cardStatus: account.cardStatus,
              cardStatusNote: account.cardStatusNote ?? null,
            })),
          })),
        };
      }),
  );
}

function registerListTransactionsTool(mcpServer: McpServer, context: BankingToolContext): void {
  mcpServer.registerTool(
    'list_transactions',
    {
      title: 'List transactions',
      description: 'List the card transactions of one account. Risk: read.',
      inputSchema: BANKING_TOOL_INPUT_SCHEMAS.list_transactions,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ accountId }) =>
      await runBankingTool(() => {
        if (context.repository.findAccount(accountId) === null) {
          throw new ToolInputError(`No account ${accountId}.`);
        }
        return {
          accountId,
          transactions: context.repository.listTransactionsOfAccount(accountId).map((transaction) => ({
            transactionId: transaction.transactionId,
            bookedAt: transaction.bookedAt,
            merchantName: transaction.merchantName,
            amount: formatEuroAmount(transaction.amountInCents),
          })),
        };
      }),
  );
}

function doesCustomerMatchQuery(
  customer: { customerId: string; fullName: string; email: string },
  query: string,
): boolean {
  const normalisedQuery = query.trim().toLowerCase();
  if (normalisedQuery === WILDCARD_QUERY) {
    return true;
  }
  return [customer.customerId, customer.fullName, customer.email].some((field) =>
    field.toLowerCase().includes(normalisedQuery),
  );
}
