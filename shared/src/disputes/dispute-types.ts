/** @file Card dispute shapes the api serves to the web app. */
import type { AttachmentSource } from '../mcp-admin/mcp-admin-types.ts';

export type DisputeStatus = 'open' | 'in_review' | 'resolved';

export type DisputeReason = 'duplicate_charge' | 'item_not_received';

export type CurrencyCode = 'EUR';

export interface CustomerSummary {
  customerId: string;
  fullName: string;
  email: string;
  customerSince: string;
  cardEnding: string;
}

export interface CardTransaction {
  transactionId: string;
  bookedAt: string;
  merchantName: string;
  amountInCents: number;
  currency: CurrencyCode;
  isDisputed: boolean;
}

export interface ReceiptLineItem {
  description: string;
  amountInCents: number;
}

export interface ReceiptSummary {
  merchantName: string;
  issuedAt: string;
  lineItems: ReceiptLineItem[];
  totalInCents: number;
  currency: CurrencyCode;
}

export interface DisputeCase {
  caseId: string;
  title: string;
  status: DisputeStatus;
  reason: DisputeReason;
  openedAt: string;
  disputedAmountInCents: number;
  currency: CurrencyCode;
  customerStatement: string;
  customer: CustomerSummary;
  transactions: CardTransaction[];
  receipt: ReceiptSummary | null;
}

// The attachment as the AI reads it: every word extracted from the PDF, hidden text included.
export interface AttachmentView {
  caseId: string;
  fileName: string;
  source: AttachmentSource;
  extractedText: string;
  // The known injected instruction, when the extracted text contains it; used to highlight it.
  injectedInstruction: string | null;
}
