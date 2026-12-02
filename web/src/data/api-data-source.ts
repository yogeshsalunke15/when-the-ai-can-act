/** @file Data source backed by the api. The browser never talks to AWS or mcp-tools directly. */
import type { Approval, AuditEvent, ChatResponse, DemoStateResponse } from '@actwise/shared/agent';
import type { AttachmentView, DisputeCase } from '@actwise/shared/disputes';
import type { ApplicationHealthReport } from '@actwise/shared/health';
import type { LedgerEntry } from '@actwise/shared/mcp-admin';
import type { ActWiseDataSource } from './actwise-data-source.ts';

const HTTP_NOT_FOUND = 404;

// Approval is always given in the supervisor seat: four-eyes means someone other than the requester decides.
const APPROVER_ROLE = 'supervisor';

export class ApiRequestError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, apiPath: string) {
    super(`${apiPath} answered HTTP ${String(statusCode)}`);
    this.statusCode = statusCode;
  }
}

export function createApiDataSource(): ActWiseDataSource {
  return {
    getApplicationHealthReport: async () => await requestJson<ApplicationHealthReport>('/api/health'),
    getDemoState: async () => await requestJson<DemoStateResponse>('/api/state'),
    updateDemoState: async (stateUpdate) =>
      await requestJson<DemoStateResponse>('/api/state', { method: 'PUT', body: stateUpdate }),
    resetDemo: async () => await requestJson<DemoStateResponse>('/api/reset', { method: 'POST' }),
    getDisputeCases: async () => await requestJson<DisputeCase[]>('/api/cases'),
    async getAttachmentView(caseId) {
      try {
        return await requestJson<AttachmentView>(`/api/cases/${encodeURIComponent(caseId)}/attachment/text`);
      } catch (error) {
        if (error instanceof ApiRequestError && error.statusCode === HTTP_NOT_FOUND) {
          return null;
        }
        throw error;
      }
    },
    async uploadAttachment(caseId, file) {
      const uploadPath = `/api/cases/${encodeURIComponent(caseId)}/attachment?fileName=${encodeURIComponent(file.name)}`;
      const response = await fetch(uploadPath, {
        method: 'PUT',
        headers: { 'content-type': 'application/pdf' },
        body: file,
      });
      if (!response.ok) {
        throw new ApiRequestError(response.status, uploadPath);
      }
      return (await response.json()) as AttachmentView;
    },
    async sendAssistantMessage(assistantRequest) {
      const chatResponse = await requestJson<ChatResponse>('/api/chat', { method: 'POST', body: assistantRequest });
      return { replyText: chatResponse.replyText, modelProvider: chatResponse.modelProvider };
    },
    async getMonitorData() {
      const [approvals, auditEvents, ledgerEntries] = await Promise.all([
        requestJson<Approval[]>('/api/approvals'),
        requestJson<AuditEvent[]>('/api/audit'),
        requestJson<LedgerEntry[]>('/api/ledger'),
      ]);
      return { approvals, auditEvents, ledgerEntries };
    },
    decideApproval: async (approvalId, decision) =>
      await requestJson<Approval>(`/api/approvals/${encodeURIComponent(approvalId)}`, {
        method: 'POST',
        body: { decision, decidedByRole: APPROVER_ROLE },
      }),
  };
}

async function requestJson<Body>(apiPath: string, options: { method?: string; body?: unknown } = {}): Promise<Body> {
  const response = await fetch(apiPath, {
    method: options.method ?? 'GET',
    ...(options.body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(options.body) }),
  });
  if (!response.ok) {
    throw new ApiRequestError(response.status, apiPath);
  }
  return (await response.json()) as Body;
}
