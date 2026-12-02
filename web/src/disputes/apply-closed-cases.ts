/** @file Shows cases the presenter closed in this browser as closed; the stored case data is never changed. */
import type { DisputeCase } from '@actwise/shared/disputes';

export function applyClosedCases(
  disputeCases: readonly DisputeCase[],
  closedCaseIds: ReadonlySet<string>,
): DisputeCase[] {
  return disputeCases.map((disputeCase) =>
    closedCaseIds.has(disputeCase.caseId) ? { ...disputeCase, status: 'resolved' } : disputeCase,
  );
}
