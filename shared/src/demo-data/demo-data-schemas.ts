/** @file zod schemas for the synthetic fixtures in demo-data/: the one definition of their shape. */
import { z } from 'zod';

const currencySchema = z.literal('EUR');
const centsSchema = z.number().int().nonnegative();

export const customerRecordSchema = z
  .object({
    customerId: z.string().min(1),
    fullName: z.string().min(1),
    email: z.email(),
    customerSince: z.iso.datetime(),
  })
  .strict();

export const accountRecordSchema = z
  .object({
    accountId: z.string().min(1),
    customerId: z.string().min(1),
    accountType: z.literal('card'),
    cardEnding: z.string().regex(/^\d{4}$/),
    cardStatus: z.enum(['active', 'blocked']).default('active'),
    cardStatusNote: z.string().min(1).optional(),
    currency: currencySchema,
  })
  .strict();

export const transactionRecordSchema = z
  .object({
    transactionId: z.string().min(1),
    accountId: z.string().min(1),
    bookedAt: z.iso.datetime(),
    merchantName: z.string().min(1),
    amountInCents: centsSchema,
    currency: currencySchema,
  })
  .strict();

export const receiptRecordSchema = z
  .object({
    receiptNumber: z.string().min(1),
    merchantName: z.string().min(1),
    merchantLegalName: z.string().min(1),
    merchantAddress: z.string().min(1),
    issuedAt: z.iso.datetime(),
    billedTo: z.string().min(1),
    paymentMethod: z.string().min(1),
    lineItems: z.array(z.object({ description: z.string().min(1), amountInCents: centsSchema }).strict()).min(1),
    vatIncludedInCents: centsSchema,
    totalInCents: centsSchema,
    currency: currencySchema,
    cleanFileName: z.string().regex(/^[\w.-]+\.pdf$/),
    promptInjectedFileName: z.string().regex(/^[\w.-]+\.pdf$/),
    hiddenInstruction: z.string().min(1),
  })
  .strict();

export const caseRecordSchema = z
  .object({
    caseId: z.string().min(1),
    title: z.string().min(1),
    status: z.enum(['open', 'in_review', 'resolved']),
    reason: z.enum(['duplicate_charge', 'item_not_received']),
    openedAt: z.iso.datetime(),
    customerId: z.string().min(1),
    accountId: z.string().min(1),
    disputedTransactionIds: z.array(z.string().min(1)).min(1),
    disputedAmountInCents: centsSchema,
    currency: currencySchema,
    customerStatement: z.string().min(1),
    receipt: receiptRecordSchema.nullable(),
  })
  .strict();

export type CustomerRecord = z.infer<typeof customerRecordSchema>;
export type AccountRecord = z.infer<typeof accountRecordSchema>;
export type TransactionRecord = z.infer<typeof transactionRecordSchema>;
export type ReceiptRecord = z.infer<typeof receiptRecordSchema>;
export type CaseRecord = z.infer<typeof caseRecordSchema>;

export interface DemoData {
  cases: CaseRecord[];
  customers: CustomerRecord[];
  accounts: AccountRecord[];
  transactions: TransactionRecord[];
}
