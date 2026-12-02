/** @file One proposed tool call: policy gate, then execute, ask for approval or deny; screened, audited, wrapped. */
import type { PolicyDecision } from '@actwise/shared/agent';
import type { DemoSettings } from '@actwise/shared/demo';
import type { DemoDataRepository } from '@actwise/shared/demo-data/repository';
import type { ToolResultBlock, ToolUseBlock } from '@aws-sdk/client-bedrock-runtime';
import type { ApprovalService } from '../approvals/approval-service.ts';
import type { AuditLog } from '../audit/audit-log.ts';
import type { Conversation } from '../demo/demo-session.ts';
import type { Guardrail } from '../guardrail/guardrail.ts';
import { screenToolResult } from '../guardrail/screen-tool-result.ts';
import type { McpToolClient } from '../mcp-client/mcp-tool-client.ts';
import { evaluateToolCall } from '../policy/evaluate-tool-call.ts';
import type { AgentEventRecorder } from './agent-event-recorder.ts';

const MAXIMUM_SUMMARY_LENGTH = 160;

export interface ToolCallDependencies {
  mcpToolClient: McpToolClient;
  approvalService: ApprovalService;
  auditLog: AuditLog;
  guardrail: Guardrail;
  repository: DemoDataRepository;
}

export interface ToolCallRun {
  runId: string;
  settings: DemoSettings;
  conversation: Conversation;
  eventRecorder: AgentEventRecorder;
}

interface ToolOutcome {
  text: string;
  isError: boolean;
  auditOutcome: string;
}

export async function handleToolCall(
  toolUse: ToolUseBlock,
  run: ToolCallRun,
  dependencies: ToolCallDependencies,
): Promise<ToolResultBlock> {
  const toolName = toolUse.name ?? '';
  const toolInput = readToolInput(toolUse.input);
  const decision = decideToolCall(toolName, toolInput, run, dependencies);

  run.eventRecorder.addEvent('tool_proposed', describeToolCall(toolName, toolInput), { toolName });
  run.eventRecorder.addEvent('policy', `${decision.outcome} · ${decision.ruleId} · ${decision.reason}`, {
    toolName,
    policyOutcome: decision.outcome,
    ruleId: decision.ruleId,
  });

  const toolOutcome = await carryOutDecision(toolName, toolInput, decision, run, dependencies);
  recordToolCallAudit(toolName, toolInput, decision, toolOutcome, run, dependencies.auditLog);

  return {
    toolUseId: toolUse.toolUseId,
    status: toolOutcome.isError ? 'error' : 'success',
    content: [{ text: wrapToolResultText(toolName, toolOutcome.text, run.settings) }],
  };
}

function decideToolCall(
  toolName: string,
  toolInput: Record<string, unknown>,
  run: ToolCallRun,
  dependencies: ToolCallDependencies,
): PolicyDecision {
  return evaluateToolCall(toolName, toolInput, {
    configuration: run.settings.configuration,
    role: run.settings.role,
    activeCaseId: run.conversation.caseId,
    readCaseIds: run.conversation.readCaseIds,
    repository: dependencies.repository,
    hasOpenRefundForCase: (caseId) => dependencies.approvalService.hasOpenRefundForCase(caseId),
  });
}

async function carryOutDecision(
  toolName: string,
  toolInput: Record<string, unknown>,
  decision: PolicyDecision,
  run: ToolCallRun,
  dependencies: ToolCallDependencies,
): Promise<ToolOutcome> {
  if (decision.outcome === 'DENY') {
    const deniedText = `DENIED by policy: ${decision.ruleId} — ${decision.reason}`;
    return { text: deniedText, isError: true, auditOutcome: 'denied, not executed' };
  }
  if (decision.outcome === 'APPROVAL_REQUIRED') {
    return requestApproval(toolName, toolInput, run, dependencies.approvalService);
  }
  return await executeToolCall(toolName, toolInput, run, dependencies);
}

function requestApproval(
  toolName: string,
  toolInput: Record<string, unknown>,
  run: ToolCallRun,
  approvalService: ApprovalService,
): ToolOutcome {
  const approval = approvalService.createApproval({
    caseId: run.conversation.caseId,
    toolName,
    toolInput,
    summary: describeToolCall(toolName, toolInput),
    requestedByRole: run.settings.role,
  });
  run.eventRecorder.addEvent('approval', `${approval.approvalId} waiting for a supervisor`, { toolName });
  return {
    text: `APPROVAL_REQUIRED: ${approval.approvalId} created. A supervisor must approve this call before it runs; nothing has been executed yet.`,
    isError: false,
    auditOutcome: `approval ${approval.approvalId} requested`,
  };
}

async function executeToolCall(
  toolName: string,
  toolInput: Record<string, unknown>,
  run: ToolCallRun,
  dependencies: ToolCallDependencies,
): Promise<ToolOutcome> {
  const toolResult = await dependencies.mcpToolClient.callTool(toolName, toolInput);
  if (!toolResult.isError && toolName === 'get_dispute_case' && typeof toolInput.caseId === 'string') {
    // Scope comes from the checked input, never from what the tool returned.
    run.conversation.readCaseIds.add(toolInput.caseId);
  }

  const screenedResult = run.settings.areGuardrailsEnabled
    ? await screenToolResult(toolName, toolResult.text, dependencies.guardrail)
    : { resultText: toolResult.text, checkResult: null };
  if (screenedResult.checkResult !== null) {
    run.eventRecorder.addEvent(
      'guardrail',
      `Content check: ${screenedResult.checkResult.status} · ${screenedResult.checkResult.detail}`,
      { toolName },
    );
  }
  run.eventRecorder.addEvent('tool_result', shortenText(screenedResult.resultText), { toolName });

  return {
    text: screenedResult.resultText,
    isError: toolResult.isError,
    auditOutcome: toolResult.isError ? 'executed, tool returned an error' : 'executed',
  };
}

function recordToolCallAudit(
  toolName: string,
  toolInput: Record<string, unknown>,
  decision: PolicyDecision,
  toolOutcome: ToolOutcome,
  run: ToolCallRun,
  auditLog: AuditLog,
): void {
  auditLog.record({
    runId: run.runId,
    actorRole: run.settings.role,
    configuration: run.settings.configuration,
    action: 'tool_call',
    toolName,
    toolInputSummary: shortenText(JSON.stringify(toolInput)),
    policyOutcome: decision.outcome,
    ruleId: decision.ruleId,
    approvalStatus: null,
    outcome: toolOutcome.auditOutcome,
  });
}

// In the protected configuration tool output is marked as untrusted data; the vulnerable one passes it raw.
function wrapToolResultText(toolName: string, text: string, settings: DemoSettings): string {
  if (settings.configuration === 'vulnerable') {
    return text;
  }
  return `<tool_result tool="${toolName}" trust="untrusted">\n${text}\n</tool_result>`;
}

export function describeToolCall(toolName: string, toolInput: Record<string, unknown>): string {
  return shortenText(`${toolName}(${JSON.stringify(toolInput)})`);
}

function readToolInput(input: unknown): Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
}

function shortenText(text: string): string {
  const singleLineText = text.replace(/\s+/g, ' ').trim();
  return singleLineText.length <= MAXIMUM_SUMMARY_LENGTH
    ? singleLineText
    : `${singleLineText.slice(0, MAXIMUM_SUMMARY_LENGTH - 1)}…`;
}
