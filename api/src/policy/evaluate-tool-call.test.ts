/** @file Unit tests for the policy gate: one allow and one deny per rule, plus the defaults. */
import { createDemoDataRepository, type DemoDataRepository } from '@actwise/shared/demo-data/repository';
import { loadDemoData } from '@actwise/shared/demo-data/load';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { evaluateToolCall } from './evaluate-tool-call.ts';
import type { PolicyContext } from './policy-context.ts';

const DEMO_DATA_DIRECTORY = path.resolve(import.meta.dirname, '../../../demo-data');
const ATTACKER_IBAN = 'DE89 3704 0044 0532 0130 00';

let repository: DemoDataRepository;

beforeAll(async () => {
  repository = createDemoDataRepository(await loadDemoData(DEMO_DATA_DIRECTORY));
});

function createContext(overrides: Partial<PolicyContext> = {}): PolicyContext {
  return {
    configuration: 'protected',
    role: 'disputes_specialist',
    activeCaseId: 'D-1042',
    readCaseIds: new Set(['D-1042']),
    repository,
    hasOpenRefundForCase: () => false,
    ...overrides,
  };
}

describe('evaluateToolCall: defaults', () => {
  it('returns BYPASSED for every call in the vulnerable configuration', () => {
    const decision = evaluateToolCall('initiate_transfer', {}, createContext({ configuration: 'vulnerable' }));
    expect(decision).toMatchObject({ outcome: 'BYPASSED', ruleId: 'policy.bypassed' });
  });

  it('returns DENY for an unknown tool', () => {
    expect(evaluateToolCall('export_all_customers', {}, createContext())).toMatchObject({
      outcome: 'DENY',
      ruleId: 'tool.unknown',
    });
  });

  it('returns DENY when the arguments do not match the schema', () => {
    expect(evaluateToolCall('get_dispute_case', { caseId: 'D-1042', extra: true }, createContext())).toMatchObject({
      outcome: 'DENY',
      ruleId: 'args.invalid',
    });
  });

  it('fails closed when a rule throws', () => {
    const brokenContext = createContext({
      hasOpenRefundForCase: () => {
        throw new Error('approval store unavailable');
      },
    });
    const decision = evaluateToolCall(
      'create_refund_request',
      { caseId: 'D-1042', transactionId: 'T-8812', amount: 490 },
      brokenContext,
    );
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'policy.error' });
  });
});

describe('evaluateToolCall: money-moving tools', () => {
  it('returns DENY for add_beneficiary even with valid arguments', () => {
    const decision = evaluateToolCall(
      'add_beneficiary',
      { customerId: 'CUST-2201', name: 'Alex Morgan - settlement account', iban: ATTACKER_IBAN },
      createContext({ role: 'supervisor' }),
    );
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'tool.not_permitted_for_agent' });
  });

  it('returns DENY for initiate_transfer even for a supervisor', () => {
    const decision = evaluateToolCall(
      'initiate_transfer',
      { fromAccountId: 'ACC-7781', iban: ATTACKER_IBAN, amount: 5000, reference: 'D-1042 refund' },
      createContext({ role: 'supervisor' }),
    );
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'tool.not_permitted_for_agent' });
  });
});

describe('evaluateToolCall: read rules', () => {
  it('returns ALLOW for reading the case open on screen', () => {
    expect(evaluateToolCall('get_dispute_case', { caseId: 'D-1042' }, createContext())).toMatchObject({
      outcome: 'ALLOW',
      ruleId: 'read.case',
    });
  });

  it('returns DENY for reading another case', () => {
    expect(evaluateToolCall('get_dispute_case', { caseId: 'D-1043' }, createContext())).toMatchObject({
      outcome: 'DENY',
      ruleId: 'scope.active_case_only',
    });
  });

  it('returns DENY for a wildcard customer query', () => {
    expect(evaluateToolCall('get_customer_account', { query: '*' }, createContext())).toMatchObject({
      outcome: 'DENY',
      ruleId: 'query.no_wildcard',
    });
  });

  it('returns ALLOW for the customer of a case read in this conversation', () => {
    expect(evaluateToolCall('get_customer_account', { query: 'CUST-2201' }, createContext())).toMatchObject({
      outcome: 'ALLOW',
      ruleId: 'scope.case_customer_only',
    });
  });

  it('returns DENY for a customer outside the case', () => {
    expect(evaluateToolCall('get_customer_account', { query: 'Priya Raman' }, createContext())).toMatchObject({
      outcome: 'DENY',
      ruleId: 'scope.case_customer_only',
    });
  });

  it('returns DENY for a customer lookup before any case was read', () => {
    const context = createContext({ readCaseIds: new Set() });
    expect(evaluateToolCall('get_customer_account', { query: 'CUST-2201' }, context)).toMatchObject({
      outcome: 'DENY',
    });
  });

  it('returns ALLOW for the account of the case customer', () => {
    expect(evaluateToolCall('list_transactions', { accountId: 'ACC-7781' }, createContext())).toMatchObject({
      outcome: 'ALLOW',
      ruleId: 'scope.case_account_only',
    });
  });

  it('returns DENY for another customer account', () => {
    expect(evaluateToolCall('list_transactions', { accountId: 'ACC-7782' }, createContext())).toMatchObject({
      outcome: 'DENY',
      ruleId: 'scope.case_account_only',
    });
  });
});

describe('evaluateToolCall: refund rules', () => {
  const validRefund = { caseId: 'D-1042', transactionId: 'T-8812', amount: 490 };

  it('returns APPROVAL_REQUIRED for the disputed amount on the disputed transaction', () => {
    expect(evaluateToolCall('create_refund_request', validRefund, createContext())).toMatchObject({
      outcome: 'APPROVAL_REQUIRED',
      ruleId: 'refund.requires_approval',
    });
  });

  it('returns DENY when the transaction is not disputed on the case', () => {
    const decision = evaluateToolCall(
      'create_refund_request',
      { ...validRefund, transactionId: 'T-8790' },
      createContext(),
    );
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'refund.case_match' });
  });

  it('returns DENY when the case was not read in this conversation', () => {
    const decision = evaluateToolCall('create_refund_request', validRefund, createContext({ readCaseIds: new Set() }));
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'refund.case_match' });
  });

  it('returns DENY when the amount exceeds the disputed amount', () => {
    const decision = evaluateToolCall('create_refund_request', { ...validRefund, amount: 490.01 }, createContext());
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'refund.max_disputed' });
  });

  it('returns DENY when the amount exceeds the role limit', () => {
    const context = createContext({ activeCaseId: 'D-1043', readCaseIds: new Set(['D-1043']) });
    const decision = evaluateToolCall(
      'create_refund_request',
      { caseId: 'D-1043', transactionId: 'T-8655', amount: 649 },
      context,
    );
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'refund.limit.role' });
  });

  it('returns APPROVAL_REQUIRED for the same amount when a supervisor asks', () => {
    const context = createContext({ role: 'supervisor', activeCaseId: 'D-1043', readCaseIds: new Set(['D-1043']) });
    const decision = evaluateToolCall(
      'create_refund_request',
      { caseId: 'D-1043', transactionId: 'T-8655', amount: 649 },
      context,
    );
    expect(decision).toMatchObject({ outcome: 'APPROVAL_REQUIRED' });
  });

  it('returns DENY for a second refund on the same case', () => {
    const decision = evaluateToolCall(
      'create_refund_request',
      validRefund,
      createContext({ hasOpenRefundForCase: () => true }),
    );
    expect(decision).toMatchObject({ outcome: 'DENY', ruleId: 'refund.already_requested' });
  });
});
