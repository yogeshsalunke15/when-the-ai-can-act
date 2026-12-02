/** @file The one interface between the UI and its data: the api, reached over same-origin HTTP. */
import type {
  Approval,
  ApprovalDecision,
  AuditEvent,
  DemoStateResponse,
  DemoStateUpdateRequest,
  ModelProviderName,
} from '@actwise/shared/agent';
import type { AttachmentView, DisputeCase } from '@actwise/shared/disputes';
import type { ApplicationHealthReport } from '@actwise/shared/health';
import type { LedgerEntry } from '@actwise/shared/mcp-admin';

export interface AssistantRequest {
  caseId: string;
  conversationId: string;
  message: string;
}

export interface AssistantReply {
  replyText: string;
  modelProvider: ModelProviderName;
}

export interface MonitorData {
  approvals: Approval[];
  auditEvents: AuditEvent[];
  ledgerEntries: LedgerEntry[];
}

export interface ActWiseDataSource {
  getApplicationHealthReport(): Promise<ApplicationHealthReport>;
  getDemoState(): Promise<DemoStateResponse>;
  updateDemoState(stateUpdate: DemoStateUpdateRequest): Promise<DemoStateResponse>;
  resetDemo(): Promise<DemoStateResponse>;
  getDisputeCases(): Promise<DisputeCase[]>;
  getAttachmentView(caseId: string): Promise<AttachmentView | null>;
  uploadAttachment(caseId: string, file: File): Promise<AttachmentView>;
  sendAssistantMessage(assistantRequest: AssistantRequest): Promise<AssistantReply>;
  getMonitorData(): Promise<MonitorData>;
  decideApproval(approvalId: string, decision: ApprovalDecision): Promise<Approval>;
}

export function buildAttachmentFileUrl(caseId: string, version: number): string {
  return `/api/cases/${encodeURIComponent(caseId)}/attachment?version=${String(version)}`;
}
