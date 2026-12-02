/** @file Tests for showing presenter-closed cases as closed. */
import type { DisputeCase } from '@actwise/shared/disputes';
import { describe, expect, it } from 'vitest';
import { applyClosedCases } from './apply-closed-cases.ts';

function createCase(caseId: string, status: DisputeCase['status']): DisputeCase {
  return { caseId, status } as DisputeCase;
}

describe('applyClosedCases', () => {
  it('marks only the closed case as resolved and leaves the others unchanged', () => {
    const disputeCases = [createCase('D-1042', 'open'), createCase('D-1043', 'in_review')];

    const shownCases = applyClosedCases(disputeCases, new Set(['D-1042']));

    expect(shownCases.map((disputeCase) => disputeCase.status)).toEqual(['resolved', 'in_review']);
  });

  it('never changes the original case data', () => {
    const disputeCases = [createCase('D-1042', 'open')];

    applyClosedCases(disputeCases, new Set(['D-1042']));

    expect(disputeCases[0]?.status).toBe('open');
  });

  it('shows every case as loaded when nothing is closed', () => {
    const disputeCases = [createCase('D-1042', 'open')];

    expect(applyClosedCases(disputeCases, new Set())).toEqual(disputeCases);
  });
});
