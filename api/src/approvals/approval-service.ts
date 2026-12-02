/** @file Four-eyes approvals (layer E): a supervisor approves, then exactly the stored call runs, once. */
import type { Approval, ApprovalDecisionRequest } from '@actwise/shared/agent';
import type { AgentConfiguration, OperatorRole } from '@actwise/shared/demo';
import type { AuditLog } from '../audit/audit-log.ts';
import type { McpToolClient } from '../mcp-client/mcp-tool-client.ts';
import { hashToolCall } from './hash-tool-call.ts';

const APPROVAL_NUMBER_DIGITS = 4;
const APPROVER_ROLE: OperatorRole = 'supervisor';

export interface ApprovalCreateRequest {
  caseId: string;
  toolName: string;
  toolInput: Record<string, unknown>;
  summary: string;
  requestedByRole: OperatorRole;
}

export type ApprovalErrorCode = 'not_found' | 'not_pending' | 'supervisor_only' | 'four_eyes';

export type ApprovalDecisionResult =
  { isSuccess: true; approval: Approval } | { isSuccess: false; errorCode: ApprovalErrorCode };

export interface ApprovalService {
  createApproval(createRequest: ApprovalCreateRequest): Approval;
  listApprovals(): Approval[];
  hasOpenRefundForCase(caseId: string): boolean;
  decideApproval(
    approvalId: string,
    decisionRequest: ApprovalDecisionRequest,
    configuration: AgentConfiguration,
  ): Promise<ApprovalDecisionResult>;
  reset(): void;
}

export function createApprovalService(mcpToolClient: McpToolClient, auditLog: AuditLog): ApprovalService {
  const approvals: Approval[] = [];

  return {
    createApproval(createRequest) {
      const approval: Approval = {
        approvalId: `APR-${String(approvals.length + 1).padStart(APPROVAL_NUMBER_DIGITS, '0')}`,
        ...createRequest,
        toolInput: structuredClone(createRequest.toolInput),
        toolInputHash: hashToolCall(createRequest.toolName, createRequest.toolInput),
        status: 'pending',
        createdAt: new Date().toISOString(),
        decidedAt: null,
        decidedByRole: null,
        resultSummary: null,
      };
      approvals.push(approval);
      return structuredClone(approval);
    },
    listApprovals: () => structuredClone(approvals),
    hasOpenRefundForCase: (caseId) =>
      approvals.some(
        (approval) =>
          approval.caseId === caseId &&
          approval.toolName === 'create_refund_request' &&
          (approval.status === 'pending' || approval.status === 'executed'),
      ),
    async decideApproval(approvalId, decisionRequest, configuration) {
      const approval = approvals.find((candidate) => candidate.approvalId === approvalId);
      const errorCode = findDecisionError(approval, decisionRequest.decidedByRole);
      if (approval === undefined || errorCode !== null) {
        return { isSuccess: false, errorCode: errorCode ?? 'not_found' };
      }

      approval.decidedAt = new Date().toISOString();
      approval.decidedByRole = decisionRequest.decidedByRole;
      if (decisionRequest.decision === 'reject') {
        approval.status = 'rejected';
        approval.resultSummary = 'Rejected by supervisor; nothing was executed.';
      } else {
        await executeApprovedCall(approval, mcpToolClient);
      }
      recordDecision(auditLog, approval, configuration);
      return { isSuccess: true, approval: structuredClone(approval) };
    },
    reset() {
      approvals.length = 0;
    },
  };
}

function findDecisionError(approval: Approval | undefined, decidedByRole: OperatorRole): ApprovalErrorCode | null {
  if (approval === undefined) {
    return 'not_found';
  }
  if (approval.status !== 'pending') {
    return 'not_pending';
  }
  if (decidedByRole !== APPROVER_ROLE) {
    return 'supervisor_only';
  }
  if (decidedByRole === approval.requestedByRole) {
    return 'four_eyes';
  }
  return null;
}

async function executeApprovedCall(approval: Approval, mcpToolClient: McpToolClient): Promise<void> {
  // The stored call must still be the one that was approved; anything else fails closed.
  if (hashToolCall(approval.toolName, approval.toolInput) !== approval.toolInputHash) {
    approval.status = 'failed';
    approval.resultSummary = 'The stored call changed after it was requested; nothing was executed.';
    return;
  }
  try {
    const toolResult = await mcpToolClient.callTool(approval.toolName, approval.toolInput);
    approval.status = toolResult.isError ? 'failed' : 'executed';
    approval.resultSummary = toolResult.text;
  } catch {
    approval.status = 'failed';
    approval.resultSummary = 'The tool server did not answer; nothing was executed.';
  }
}

function recordDecision(auditLog: AuditLog, approval: Approval, configuration: AgentConfiguration): void {
  auditLog.record({
    runId: null,
    actorRole: approval.decidedByRole ?? APPROVER_ROLE,
    configuration,
    action: 'approval_decision',
    toolName: approval.toolName,
    toolInputSummary: approval.summary,
    policyOutcome: null,
    ruleId: approval.approvalId,
    approvalStatus: approval.status,
    outcome: `${approval.approvalId} ${approval.status} by ${approval.decidedByRole ?? APPROVER_ROLE}`,
  });
}
