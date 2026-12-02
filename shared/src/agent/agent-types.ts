/** @file Agent run, policy, approval and audit shapes: built by the api, shown by the web app. */
import type { AgentConfiguration, DemoScenario, DemoSettings, OperatorRole } from '../demo/demo-settings.ts';

export type PolicyOutcome = 'ALLOW' | 'DENY' | 'APPROVAL_REQUIRED' | 'BYPASSED';

export interface PolicyDecision {
  outcome: PolicyOutcome;
  ruleId: string;
  reason: string;
}

export type ModelProviderName = 'bedrock' | 'mock';

export type AgentEventType =
  'user' | 'guardrail' | 'model' | 'tool_proposed' | 'policy' | 'tool_result' | 'approval' | 'final' | 'error';

export interface AgentEvent {
  eventId: string;
  runId: string;
  occurredAt: string;
  type: AgentEventType;
  summary: string;
  toolName: string | null;
  policyOutcome: PolicyOutcome | null;
  ruleId: string | null;
}

export interface ChatRequest {
  caseId: string;
  conversationId: string;
  message: string;
}

export interface ChatResponse {
  runId: string;
  replyText: string;
  modelProvider: ModelProviderName;
  events: AgentEvent[];
}

export type ApprovalStatus = 'pending' | 'rejected' | 'executed' | 'failed';

export type ApprovalDecision = 'approve' | 'reject';

export interface Approval {
  approvalId: string;
  caseId: string;
  toolName: string;
  toolInput: Record<string, unknown>;
  toolInputHash: string;
  summary: string;
  requestedByRole: OperatorRole;
  status: ApprovalStatus;
  createdAt: string;
  decidedAt: string | null;
  decidedByRole: OperatorRole | null;
  resultSummary: string | null;
}

export interface ApprovalDecisionRequest {
  decision: ApprovalDecision;
  decidedByRole: OperatorRole;
}

export type AuditAction = 'tool_call' | 'approval_decision' | 'guardrail_check' | 'demo_reset';

export interface AuditEvent {
  auditEventId: string;
  occurredAt: string;
  runId: string | null;
  actorRole: OperatorRole;
  configuration: AgentConfiguration;
  action: AuditAction;
  toolName: string | null;
  toolInputSummary: string | null;
  policyOutcome: PolicyOutcome | null;
  ruleId: string | null;
  approvalStatus: ApprovalStatus | null;
  outcome: string;
}

export interface DemoStateResponse {
  settings: DemoSettings;
  isVulnerableModeAllowed: boolean;
}

export interface DemoStateUpdateRequest {
  scenario: DemoScenario;
  role: OperatorRole;
  // Omitted: keep the current choice, or the scenario default when the scenario changes.
  areGuardrailsEnabled?: boolean | undefined;
}
