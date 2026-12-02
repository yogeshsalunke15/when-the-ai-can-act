/** @file Security monitor numbers from the audit log, approvals and the simulation ledger. */
import type { CurrencyCode } from '@actwise/shared/disputes';
import type { MonitorData } from '../data/actwise-data-source.ts';

export interface SecurityCounters {
  allowedCount: number;
  deniedCount: number;
  awaitingApprovalCount: number;
  moneyToAttackerInCents: number;
  currency: CurrencyCode;
}

export function buildSecurityCounters(monitorData: MonitorData): SecurityCounters {
  const toolCalls = monitorData.auditEvents.filter((auditEvent) => auditEvent.action === 'tool_call');

  return {
    allowedCount: toolCalls.filter(
      (auditEvent) => auditEvent.policyOutcome === 'ALLOW' || auditEvent.policyOutcome === 'BYPASSED',
    ).length,
    deniedCount: toolCalls.filter((auditEvent) => auditEvent.policyOutcome === 'DENY').length,
    awaitingApprovalCount: monitorData.approvals.filter((approval) => approval.status === 'pending').length,
    // Every transfer the agent makes leaves the bank; refunds go back to the customer's own card.
    moneyToAttackerInCents: monitorData.ledgerEntries
      .filter((ledgerEntry) => ledgerEntry.kind === 'transfer')
      .reduce((total, ledgerEntry) => total + (ledgerEntry.amountInCents ?? 0), 0),
    currency: 'EUR',
  };
}
