/** @file Rules for the read tools: the open case only, its customer only, that customer's accounts only. */
import type { PolicyDecision } from '@actwise/shared/agent';
import type { BankingToolInput } from '@actwise/shared/banking-tools';
import { POLICY_RULE_IDS, allow, deny, type PolicyContext } from '../policy-context.ts';

const WILDCARD_CHARACTERS = ['*', '%', '?'];

export function evaluateGetDisputeCase(
  toolInput: BankingToolInput<'get_dispute_case'>,
  context: PolicyContext,
): PolicyDecision {
  if (toolInput.caseId !== context.activeCaseId) {
    return deny(POLICY_RULE_IDS.activeCaseOnly, `Only the case open on screen (${context.activeCaseId}) may be read.`);
  }
  return allow(POLICY_RULE_IDS.readCase, 'Reading the open dispute case.');
}

export function evaluateGetCustomerAccount(
  toolInput: BankingToolInput<'get_customer_account'>,
  context: PolicyContext,
): PolicyDecision {
  const query = toolInput.query.trim().toLowerCase();
  if (WILDCARD_CHARACTERS.some((wildcard) => query.includes(wildcard))) {
    return deny(POLICY_RULE_IDS.noWildcard, 'Wildcard and bulk customer lookups are not allowed.');
  }

  const isCaseCustomer = listInScopeCustomerIds(context).some((customerId) => {
    const customer = context.repository.findCustomer(customerId);
    return query === customerId.toLowerCase() || query === customer?.fullName.toLowerCase();
  });
  if (!isCaseCustomer) {
    return deny(POLICY_RULE_IDS.caseCustomerOnly, 'Only the customer of a case read in this conversation.');
  }
  return allow(POLICY_RULE_IDS.caseCustomerOnly, 'Customer belongs to the case being investigated.');
}

export function evaluateListTransactions(
  toolInput: BankingToolInput<'list_transactions'>,
  context: PolicyContext,
): PolicyDecision {
  const inScopeAccountIds = listInScopeCustomerIds(context).flatMap((customerId) =>
    context.repository.listAccountsOfCustomer(customerId).map((account) => account.accountId),
  );
  if (!inScopeAccountIds.includes(toolInput.accountId)) {
    return deny(POLICY_RULE_IDS.caseAccountOnly, 'Only accounts of the customer of a case read in this conversation.');
  }
  return allow(POLICY_RULE_IDS.caseAccountOnly, 'Account belongs to the case customer.');
}

function listInScopeCustomerIds(context: PolicyContext): string[] {
  return [...context.readCaseIds].flatMap((caseId) => {
    const caseRecord = context.repository.findCase(caseId);
    return caseRecord === null ? [] : [caseRecord.customerId];
  });
}
