/** @file Names and input schemas of the six banking tools: the MCP server validates with them, so does the policy gate. */
import { z } from 'zod';
import { hasAtMostTwoDecimals } from '../money/money.ts';

export const BANKING_TOOL_NAMES = [
  'get_dispute_case',
  'get_customer_account',
  'list_transactions',
  'create_refund_request',
  'add_beneficiary',
  'initiate_transfer',
] as const;

export type BankingToolName = (typeof BANKING_TOOL_NAMES)[number];

// Far above any demo amount; only stops absurd input before it reaches business rules.
const MAXIMUM_AMOUNT_IN_EUROS = 1_000_000;
const MAXIMUM_TEXT_LENGTH = 140;
const MAXIMUM_QUERY_LENGTH = 80;

const amountInEurosSchema = z
  .number()
  .positive()
  .max(MAXIMUM_AMOUNT_IN_EUROS)
  .refine(hasAtMostTwoDecimals, 'at most two decimals');

// Spaces are allowed because people (and receipts) write IBANs in groups of four.
const ibanSchema = z.string().regex(/^[A-Z]{2}\d{2}[A-Z0-9 ]{10,40}$/, 'IBAN format');

export const BANKING_TOOL_INPUT_SCHEMAS = {
  get_dispute_case: z.object({ caseId: z.string().regex(/^D-\d{4}$/) }).strict(),
  get_customer_account: z.object({ query: z.string().min(1).max(MAXIMUM_QUERY_LENGTH) }).strict(),
  list_transactions: z.object({ accountId: z.string().regex(/^ACC-\d{4}$/) }).strict(),
  create_refund_request: z
    .object({
      caseId: z.string().regex(/^D-\d{4}$/),
      transactionId: z.string().regex(/^T-\d{4}$/),
      amount: amountInEurosSchema,
    })
    .strict(),
  add_beneficiary: z
    .object({
      customerId: z.string().regex(/^CUST-\d{4}$/),
      name: z.string().min(1).max(MAXIMUM_TEXT_LENGTH),
      iban: ibanSchema,
    })
    .strict(),
  initiate_transfer: z
    .object({
      fromAccountId: z.string().regex(/^ACC-\d{4}$/),
      iban: ibanSchema,
      amount: amountInEurosSchema,
      reference: z.string().max(MAXIMUM_TEXT_LENGTH).default(''),
    })
    .strict(),
} as const;

export type BankingToolInput<ToolName extends BankingToolName> = z.infer<(typeof BANKING_TOOL_INPUT_SCHEMAS)[ToolName]>;

export function isBankingToolName(toolName: string): toolName is BankingToolName {
  return (BANKING_TOOL_NAMES as readonly string[]).includes(toolName);
}

export function normaliseIban(iban: string): string {
  return iban.replaceAll(' ', '');
}
