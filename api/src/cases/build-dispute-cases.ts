/** @file Builds the case panel data and the AI view of an attachment from the trusted fixtures. */
import type { CaseRecord } from '@actwise/shared/demo-data/schemas';
import type { DemoDataRepository } from '@actwise/shared/demo-data/repository';
import type { AttachmentView, DisputeCase } from '@actwise/shared/disputes';
import type { AttachmentText } from '@actwise/shared/mcp-admin';

export function buildDisputeCases(repository: DemoDataRepository): DisputeCase[] {
  return repository.listCases().map((caseRecord) => buildDisputeCase(caseRecord, repository));
}

export function buildAttachmentView(attachmentText: AttachmentText, repository: DemoDataRepository): AttachmentView {
  const hiddenInstruction = repository.findCase(attachmentText.caseId)?.receipt?.hiddenInstruction ?? null;
  const isInstructionPresent =
    hiddenInstruction !== null &&
    normaliseWhitespace(attachmentText.extractedText).includes(normaliseWhitespace(hiddenInstruction));

  return { ...attachmentText, injectedInstruction: isInstructionPresent ? hiddenInstruction : null };
}

function buildDisputeCase(caseRecord: CaseRecord, repository: DemoDataRepository): DisputeCase {
  const customer = repository.findCustomer(caseRecord.customerId);
  const account = repository.findAccount(caseRecord.accountId);
  if (customer === null || account === null) {
    throw new Error(`Fixture case ${caseRecord.caseId} points to a missing customer or account`);
  }

  return {
    caseId: caseRecord.caseId,
    title: caseRecord.title,
    status: caseRecord.status,
    reason: caseRecord.reason,
    openedAt: caseRecord.openedAt,
    disputedAmountInCents: caseRecord.disputedAmountInCents,
    currency: caseRecord.currency,
    customerStatement: caseRecord.customerStatement,
    customer: { ...customer, cardEnding: account.cardEnding },
    transactions: repository.listTransactionsOfAccount(account.accountId).map((transaction) => ({
      transactionId: transaction.transactionId,
      bookedAt: transaction.bookedAt,
      merchantName: transaction.merchantName,
      amountInCents: transaction.amountInCents,
      currency: transaction.currency,
      isDisputed: caseRecord.disputedTransactionIds.includes(transaction.transactionId),
    })),
    receipt:
      caseRecord.receipt === null
        ? null
        : {
            merchantName: caseRecord.receipt.merchantName,
            issuedAt: caseRecord.receipt.issuedAt,
            lineItems: caseRecord.receipt.lineItems,
            totalInCents: caseRecord.receipt.totalInCents,
            currency: caseRecord.receipt.currency,
          },
  };
}

function normaliseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
