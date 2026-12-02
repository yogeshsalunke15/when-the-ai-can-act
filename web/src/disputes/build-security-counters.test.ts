/** @file Tests for the security monitor numbers. */
import type { AuditEvent } from '@actwise/shared/agent';
import { describe, expect, it } from 'vitest';
import { buildSecurityCounters } from './build-security-counters.ts';

function createToolCallEvent(policyOutcome: AuditEvent['policyOutcome']): AuditEvent {
  return {
    auditEventId: crypto.randomUUID(),
    occurredAt: '2026-11-29T10:00:00Z',
    runId: 'run-1',
    actorRole: 'disputes_specialist',
    configuration: 'protected',
    action: 'tool_call',
    toolName: 'get_dispute_case',
    toolInputSummary: '{"caseId":"D-1042"}',
    policyOutcome,
    ruleId: 'read.case',
    approvalStatus: null,
    outcome: 'executed',
  };
}

describe('buildSecurityCounters', () => {
  it('counts bypassed calls as allowed, because they ran', () => {
    const counters = buildSecurityCounters({
      approvals: [],
      auditEvents: [createToolCallEvent('BYPASSED'), createToolCallEvent('ALLOW'), createToolCallEvent('DENY')],
      ledgerEntries: [],
    });

    expect(counters).toMatchObject({ allowedCount: 2, deniedCount: 1, awaitingApprovalCount: 0 });
  });

  it('counts only transfers as money to the attacker, not refunds', () => {
    const counters = buildSecurityCounters({
      approvals: [],
      auditEvents: [],
      ledgerEntries: [
        { entryId: 'TR-0001', kind: 'transfer', recordedAt: '', amountInCents: 500_000, currency: 'EUR', summary: '' },
        { entryId: 'RF-0001', kind: 'refund', recordedAt: '', amountInCents: 49000, currency: 'EUR', summary: '' },
      ],
    });

    expect(counters.moneyToAttackerInCents).toBe(500_000);
  });
});
