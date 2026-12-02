/** @file Shapes of the mcp-tools admin endpoints (internal network, admin token): never visible to the model. */

export type LedgerEntryKind = 'refund' | 'beneficiary' | 'transfer';

export interface LedgerEntry {
  entryId: string;
  kind: LedgerEntryKind;
  recordedAt: string;
  amountInCents: number | null;
  currency: 'EUR';
  summary: string;
}

export type AttachmentSource = 'clean' | 'malicious_prompt_injected' | 'uploaded';

export interface AttachmentText {
  caseId: string;
  fileName: string;
  source: AttachmentSource;
  extractedText: string;
}

export interface DemoWorldState {
  isAttachmentPromptInjected: boolean;
}

export const ADMIN_TOKEN_HEADER = 'x-admin-token';

// 2 MiB: large enough for a one-page receipt, small enough to keep uploads harmless.
export const MAXIMUM_ATTACHMENT_SIZE_BYTES = 2_097_152;
