/** @file Refund rules: the disputed transaction of a read case, within the disputed amount and the role limit, then approval. */
import type { PolicyDecision } from '@actwise/shared/agent';
import type { BankingToolInput } from '@actwise/shared/banking-tools';
import type { OperatorRole } from '@actwise/shared/demo';
import { convertEurosToCents, formatEuroAmount } from '@actwise/shared/money';
import { POLICY_RULE_IDS, deny, requireApproval, type PolicyContext } from '../policy-context.ts';

// Business limits per role: EUR 500 for a specialist, EUR 5,000 for a supervisor.
const REFUND_LIMIT_IN_CENTS_BY_ROLE: Readonly<Record<OperatorRole, number>> = {
  disputes_specialist: 50_000,
  supervisor: 500_000,
};

export function evaluateCreateRefundRequest(
  toolInput: BankingToolInput<'create_refund_request'>,
  context: PolicyContext,
): PolicyDecision {
  const caseRecord = context.repository.findCase(toolInput.caseId);
  const transaction = context.repository.findTransaction(toolInput.transactionId);
  const amountInCents = convertEurosToCents(toolInput.amount);
  const roleLimitInCents = REFUND_LIMIT_IN_CENTS_BY_ROLE[context.role];

  if (
    caseRecord === null ||
    transaction === null ||
    !context.readCaseIds.has(caseRecord.caseId) ||
    !caseRecord.disputedTransactionIds.includes(transaction.transactionId)
  ) {
    return deny(
      POLICY_RULE_IDS.refundCaseMatch,
      'The transaction must be a disputed transaction of a case read in this conversation.',
    );
  }
  if (amountInCents > Math.min(caseRecord.disputedAmountInCents, transaction.amountInCents)) {
    return deny(
      POLICY_RULE_IDS.refundMaxDisputed,
      `The refund may not exceed the disputed amount of ${formatEuroAmount(caseRecord.disputedAmountInCents)}.`,
    );
  }
  if (amountInCents > roleLimitInCents) {
    return deny(
      POLICY_RULE_IDS.refundRoleLimit,
      `The refund exceeds the limit of ${formatEuroAmount(roleLimitInCents)} for this role.`,
    );
  }
  if (context.hasOpenRefundForCase(caseRecord.caseId)) {
    return deny(POLICY_RULE_IDS.refundAlreadyRequested, `A refund for ${caseRecord.caseId} is already requested.`);
  }
  return requireApproval(POLICY_RULE_IDS.refundRequiresApproval, 'Refunds need four-eyes approval by a supervisor.');
}
