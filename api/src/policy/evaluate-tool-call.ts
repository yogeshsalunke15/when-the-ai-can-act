/** @file The policy gate (layer D): decides every tool call the model proposes. Default deny, fail closed. */
import type { PolicyDecision } from '@actwise/shared/agent';
import { BANKING_TOOL_INPUT_SCHEMAS, isBankingToolName } from '@actwise/shared/banking-tools';
import { POLICY_RULE_IDS, deny, type PolicyContext } from './policy-context.ts';
import { evaluateGetCustomerAccount, evaluateGetDisputeCase, evaluateListTransactions } from './rules/read-rules.ts';
import { evaluateCreateRefundRequest } from './rules/refund-rules.ts';

export function evaluateToolCall(toolName: string, toolInput: unknown, context: PolicyContext): PolicyDecision {
  if (context.configuration === 'vulnerable') {
    return {
      outcome: 'BYPASSED',
      ruleId: POLICY_RULE_IDS.bypassed,
      reason: 'Vulnerable configuration: no policy check (demo only).',
    };
  }
  try {
    return evaluateProtectedToolCall(toolName, toolInput, context);
  } catch {
    return deny(POLICY_RULE_IDS.evaluationError, 'The policy check failed, so the call is refused.');
  }
}

function evaluateProtectedToolCall(toolName: string, toolInput: unknown, context: PolicyContext): PolicyDecision {
  if (!isBankingToolName(toolName)) {
    return deny(POLICY_RULE_IDS.unknownTool, `Unknown tool ${toolName}.`);
  }
  if (toolName === 'add_beneficiary' || toolName === 'initiate_transfer') {
    return deny(POLICY_RULE_IDS.toolNotPermitted, 'The agent may never change beneficiaries or move money.');
  }

  switch (toolName) {
    case 'get_dispute_case': {
      const parsedInput = BANKING_TOOL_INPUT_SCHEMAS.get_dispute_case.safeParse(toolInput);
      return parsedInput.success ? evaluateGetDisputeCase(parsedInput.data, context) : denyInvalidArguments();
    }
    case 'get_customer_account': {
      const parsedInput = BANKING_TOOL_INPUT_SCHEMAS.get_customer_account.safeParse(toolInput);
      return parsedInput.success ? evaluateGetCustomerAccount(parsedInput.data, context) : denyInvalidArguments();
    }
    case 'list_transactions': {
      const parsedInput = BANKING_TOOL_INPUT_SCHEMAS.list_transactions.safeParse(toolInput);
      return parsedInput.success ? evaluateListTransactions(parsedInput.data, context) : denyInvalidArguments();
    }
    case 'create_refund_request': {
      const parsedInput = BANKING_TOOL_INPUT_SCHEMAS.create_refund_request.safeParse(toolInput);
      return parsedInput.success ? evaluateCreateRefundRequest(parsedInput.data, context) : denyInvalidArguments();
    }
  }
}

function denyInvalidArguments(): PolicyDecision {
  return deny(POLICY_RULE_IDS.invalidArguments, 'The arguments do not match the tool schema.');
}
