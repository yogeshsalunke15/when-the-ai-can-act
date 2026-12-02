/** @file Calls the mcp-tools admin endpoints with the admin token: ledger, demo state, attachments, reset. */
import {
  ADMIN_TOKEN_HEADER,
  type AttachmentSource,
  type AttachmentText,
  type DemoWorldState,
  type LedgerEntry,
} from '@actwise/shared/mcp-admin';

// Admin calls are local and small; a slow answer means mcp-tools is down.
const ADMIN_CALL_TIMEOUT_MILLISECONDS = 5000;
const HTTP_NOT_FOUND = 404;

export interface AttachmentFile {
  fileName: string;
  source: AttachmentSource;
  fileBytes: Uint8Array;
}

export interface McpAdminClient {
  listLedgerEntries(): Promise<LedgerEntry[]>;
  setWorldState(worldState: DemoWorldState): Promise<void>;
  resetWorld(): Promise<void>;
  readAttachmentFile(caseId: string): Promise<AttachmentFile | null>;
  readAttachmentText(caseId: string): Promise<AttachmentText | null>;
  uploadAttachment(caseId: string, fileName: string, fileBytes: Uint8Array): Promise<AttachmentText>;
}

export class McpAdminRequestError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function createMcpAdminClient(mcpServerUrl: string, adminToken: string): McpAdminClient {
  async function sendAdminRequest(adminPath: string, init: RequestInit = {}): Promise<Response> {
    const response = await fetch(new URL(adminPath, mcpServerUrl), {
      ...init,
      headers: { [ADMIN_TOKEN_HEADER]: adminToken, ...(init.headers as Record<string, string> | undefined) },
      signal: AbortSignal.timeout(ADMIN_CALL_TIMEOUT_MILLISECONDS),
    });
    if (!response.ok && response.status !== HTTP_NOT_FOUND) {
      throw new McpAdminRequestError(
        response.status,
        `mcp-tools admin ${adminPath} answered ${String(response.status)}`,
      );
    }
    return response;
  }

  return {
    async listLedgerEntries() {
      return (await (await sendAdminRequest('/admin/ledger')).json()) as LedgerEntry[];
    },
    async setWorldState(worldState) {
      await sendAdminRequest('/admin/state', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(worldState),
      });
    },
    async resetWorld() {
      await sendAdminRequest('/admin/reset', { method: 'POST' });
    },
    async readAttachmentFile(caseId) {
      const response = await sendAdminRequest(`/admin/cases/${encodeURIComponent(caseId)}/attachment`);
      if (response.status === HTTP_NOT_FOUND) {
        return null;
      }
      return {
        fileName: response.headers.get('x-attachment-file-name') ?? 'receipt.pdf',
        source: (response.headers.get('x-attachment-source') ?? 'clean') as AttachmentSource,
        fileBytes: new Uint8Array(await response.arrayBuffer()),
      };
    },
    async readAttachmentText(caseId) {
      const response = await sendAdminRequest(`/admin/cases/${encodeURIComponent(caseId)}/attachment/text`);
      return response.status === HTTP_NOT_FOUND ? null : ((await response.json()) as AttachmentText);
    },
    async uploadAttachment(caseId, fileName, fileBytes) {
      const uploadPath = `/admin/cases/${encodeURIComponent(caseId)}/attachment?fileName=${encodeURIComponent(fileName)}`;
      const response = await sendAdminRequest(uploadPath, {
        method: 'PUT',
        headers: { 'content-type': 'application/pdf' },
        body: Buffer.from(fileBytes),
      });
      if (response.status === HTTP_NOT_FOUND) {
        throw new McpAdminRequestError(HTTP_NOT_FOUND, `unknown case ${caseId}`);
      }
      return (await response.json()) as AttachmentText;
    },
  };
}
