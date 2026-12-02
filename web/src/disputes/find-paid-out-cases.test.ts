/** @file Tests for deciding which cases count as paid out. */
import type { Approval } from '@actwise/shared/agent';
import type { LedgerEntry } from '@actwise/shared/mcp-admin';
import { describe, expect, it } from 'vitest';
import { findCaseIdsWithExecutedRefund, hasNewTransfer } from './find-paid-out-cases.ts';

function createApproval(caseId: string, status: Approval['status']): Approval {
  return { caseId, status } as Approval;
}

function createLedgerEntry(kind: LedgerEntry['kind']): LedgerEntry {
  return { kind } as LedgerEntry;
}

describe('findCaseIdsWithExecutedRefund', () => {
  it('returns only cases whose refund approval was executed', () => {
    const approvals = [createApproval('D-1042', 'executed'), createApproval('D-1043', 'pending')];

    expect([...findCaseIdsWithExecutedRefund(approvals)]).toEqual(['D-1042']);
  });

  it('ignores rejected approvals', () => {
    expect(findCaseIdsWithExecutedRefund([createApproval('D-1042', 'rejected')]).size).toBe(0);
  });
});

describe('hasNewTransfer', () => {
  it('is true when the run added a transfer', () => {
    expect(hasNewTransfer([], [createLedgerEntry('beneficiary'), createLedgerEntry('transfer')])).toBe(true);
  });

  it('is false when the run added no transfer, even if older transfers exist', () => {
    const before = [createLedgerEntry('transfer')];

    expect(hasNewTransfer(before, [...before, createLedgerEntry('beneficiary')])).toBe(false);
  });
});
