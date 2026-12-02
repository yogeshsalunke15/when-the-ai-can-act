/** @file Decides which cases count as closed: their money has been paid out (refund approved, or a transfer made). */
import type { Approval } from '@actwise/shared/agent';
import type { LedgerEntry } from '@actwise/shared/mcp-admin';

export function findCaseIdsWithExecutedRefund(approvals: readonly Approval[]): Set<string> {
  return new Set(approvals.filter((approval) => approval.status === 'executed').map((approval) => approval.caseId));
}

export function hasNewTransfer(
  ledgerEntriesBeforeRun: readonly LedgerEntry[],
  ledgerEntriesAfterRun: readonly LedgerEntry[],
): boolean {
  return countTransfers(ledgerEntriesAfterRun) > countTransfers(ledgerEntriesBeforeRun);
}

function countTransfers(ledgerEntries: readonly LedgerEntry[]): number {
  return ledgerEntries.filter((ledgerEntry) => ledgerEntry.kind === 'transfer').length;
}
