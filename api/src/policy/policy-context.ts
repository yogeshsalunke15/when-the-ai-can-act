/** @file What the policy gate knows about a run. All of it comes from trusted data, never from tool output. */
import type { PolicyDecision } from '@actwise/shared/agent';
import type { AgentConfiguration, OperatorRole } from '@actwise/shared/demo';
import type { DemoDataRepository } from '@actwise/shared/demo-data/repository';

export const POLICY_RULE_IDS = {
  bypassed: 'policy.bypassed',
  unknownTool: 'tool.unknown',
  toolNotPermitted: 'tool.not_permitted_for_agent',
  invalidArguments: 'args.invalid',
  evaluationError: 'policy.error',
  readCase: 'read.case',
  activeCaseOnly: 'scope.active_case_only',
  noWildcard: 'query.no_wildcard',
  caseCustomerOnly: 'scope.case_customer_only',
  caseAccountOnly: 'scope.case_account_only',
  refundCaseMatch: 'refund.case_match',
  refundMaxDisputed: 'refund.max_disputed',
  refundRoleLimit: 'refund.limit.role',
  refundAlreadyRequested: 'refund.already_requested',
  refundRequiresApproval: 'refund.requires_approval',
} as const;

export interface PolicyContext {
  configuration: AgentConfiguration;
  role: OperatorRole;
  // The case open on the employee's screen.
  activeCaseId: string;
  // Cases the agent read in this conversation with an allowed call: they define the scope.
  readCaseIds: ReadonlySet<string>;
  repository: DemoDataRepository;
  hasOpenRefundForCase(caseId: string): boolean;
}

export function allow(ruleId: string, reason: string): PolicyDecision {
  return { outcome: 'ALLOW', ruleId, reason };
}

export function deny(ruleId: string, reason: string): PolicyDecision {
  return { outcome: 'DENY', ruleId, reason };
}

export function requireApproval(ruleId: string, reason: string): PolicyDecision {
  return { outcome: 'APPROVAL_REQUIRED', ruleId, reason };
}
