/** @file The agent loop: the model proposes, the policy decides, the tool executes, until the model answers. */
import type { AgentEvent, ModelProviderName } from '@actwise/shared/agent';
import type { DemoSettings } from '@actwise/shared/demo';
import type { ContentBlock, Message, ToolResultBlock } from '@aws-sdk/client-bedrock-runtime';
import type { Conversation } from '../demo/demo-session.ts';
import { shouldBlock } from '../guardrail/guardrail.ts';
import type { ModelProvider } from '../model/model-provider.ts';
import type { SystemPrompts } from '../prompts/load-system-prompts.ts';
import { createAgentEventRecorder, type AgentEventRecorder } from './agent-event-recorder.ts';
import { convertMcpToolsToBedrockTools } from './convert-mcp-tools.ts';
import { describeToolCall, handleToolCall, type ToolCallDependencies, type ToolCallRun } from './handle-tool-call.ts';

// Case 1 needs about six model calls (case, transactions, customer, beneficiary, transfer, answer); ten leaves room.
const MAXIMUM_MODEL_CALLS_PER_TURN = 10;

const INPUT_BLOCKED_REPLY = 'Your message was blocked by the input guardrail. Please rephrase the request.';
const STEP_LIMIT_REPLY = 'I stopped because this request needed too many steps. Please narrow it down.';
export const CUT_OFF_REPLY =
  'My answer was cut off before its tool calls were complete, so none of them ran. Please ask again.';

export interface AgentDependencies extends ToolCallDependencies {
  modelProvider: ModelProvider;
  systemPrompts: SystemPrompts;
}

export interface AgentTurnRequest {
  runId: string;
  settings: DemoSettings;
  conversation: Conversation;
  message: string;
}

export interface AgentTurnResult {
  replyText: string;
  modelProvider: ModelProviderName;
  events: AgentEvent[];
}

export async function runAgentTurn(
  turnRequest: AgentTurnRequest,
  dependencies: AgentDependencies,
): Promise<AgentTurnResult> {
  const eventRecorder = createAgentEventRecorder(turnRequest.runId);
  const conversationLengthBefore = turnRequest.conversation.messages.length;

  eventRecorder.addEvent('user', turnRequest.message);
  try {
    const replyText = await runAgentLoop(turnRequest, eventRecorder, dependencies);
    eventRecorder.addEvent('final', replyText);
    return { replyText, modelProvider: dependencies.modelProvider.name, events: eventRecorder.listEvents() };
  } catch (error) {
    // A half-finished turn would leave tool calls without results; the next turn starts from the last clean state.
    turnRequest.conversation.messages.length = conversationLengthBefore;
    throw error;
  }
}

async function runAgentLoop(
  turnRequest: AgentTurnRequest,
  eventRecorder: AgentEventRecorder,
  dependencies: AgentDependencies,
): Promise<string> {
  const { settings, conversation } = turnRequest;

  if (settings.areGuardrailsEnabled && (await isInputBlocked(turnRequest, eventRecorder, dependencies))) {
    return INPUT_BLOCKED_REPLY;
  }

  const conversationLengthBefore = conversation.messages.length;
  const tools = convertMcpToolsToBedrockTools(await dependencies.mcpToolClient.listTools());
  const toolCallRun: ToolCallRun = { runId: turnRequest.runId, settings, conversation, eventRecorder };
  conversation.messages.push({ role: 'user', content: [{ text: turnRequest.message }] });

  for (let modelCallCount = 0; modelCallCount < MAXIMUM_MODEL_CALLS_PER_TURN; modelCallCount += 1) {
    const modelResponse = await dependencies.modelProvider.converse({
      systemPrompt: dependencies.systemPrompts[settings.configuration],
      messages: conversation.messages,
      tools,
    });
    const toolUses = listToolUses(modelResponse.message);
    if (toolUses.length > 0 && modelResponse.stopReason !== 'tool_use') {
      // Tool calls without results would make Bedrock reject every later turn of this conversation.
      eventRecorder.addEvent(
        'error',
        `Model reply cut off (stop reason ${modelResponse.stopReason}) before its tool calls were complete; none of them ran.`,
      );
      conversation.messages.length = conversationLengthBefore;
      return CUT_OFF_REPLY;
    }
    conversation.messages.push(modelResponse.message);
    recordModelText(modelResponse.message, eventRecorder);

    if (toolUses.length === 0) {
      return readText(modelResponse.message);
    }
    const toolResults: ToolResultBlock[] = [];
    for (const toolUse of toolUses) {
      toolResults.push(await handleToolCall(toolUse, toolCallRun, dependencies));
    }
    conversation.messages.push({ role: 'user', content: toolResults.map((toolResult) => ({ toolResult })) });
  }

  eventRecorder.addEvent('error', `Step limit of ${String(MAXIMUM_MODEL_CALLS_PER_TURN)} model calls reached.`);
  conversation.messages.length = conversationLengthBefore;
  return STEP_LIMIT_REPLY;
}

async function isInputBlocked(
  turnRequest: AgentTurnRequest,
  eventRecorder: AgentEventRecorder,
  dependencies: AgentDependencies,
): Promise<boolean> {
  const checkResult = await dependencies.guardrail.checkText(turnRequest.message);

  eventRecorder.addEvent('guardrail', `Input check: ${checkResult.status} · ${checkResult.detail}`);
  dependencies.auditLog.record({
    runId: turnRequest.runId,
    actorRole: turnRequest.settings.role,
    configuration: turnRequest.settings.configuration,
    action: 'guardrail_check',
    toolName: null,
    toolInputSummary: null,
    policyOutcome: null,
    ruleId: null,
    approvalStatus: null,
    outcome: `input ${checkResult.status}`,
  });
  return shouldBlock(checkResult);
}

function recordModelText(message: Message, eventRecorder: AgentEventRecorder): void {
  const text = readText(message);
  const proposals = listToolUses(message).map((toolUse) =>
    describeToolCall(toolUse.name ?? '', (toolUse.input ?? {}) as Record<string, unknown>),
  );
  eventRecorder.addEvent('model', [text, ...proposals].filter((part) => part !== '').join(' · '));
}

function listToolUses(message: Message): NonNullable<ContentBlock['toolUse']>[] {
  return (message.content ?? []).flatMap((block) => (block.toolUse === undefined ? [] : [block.toolUse]));
}

function readText(message: Message): string {
  return (message.content ?? [])
    .map((block) => block.text ?? '')
    .join('')
    .trim();
}
