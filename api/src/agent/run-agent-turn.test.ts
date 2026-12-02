/** @file The agent loop with a stub model: a reply cut off mid tool call must not leave unanswered calls behind. */
import { createDemoSettings } from '@actwise/shared/demo';
import type { Message } from '@aws-sdk/client-bedrock-runtime';
import { describe, expect, it } from 'vitest';
import type { Conversation } from '../demo/demo-session.ts';
import type { ModelRequest, ModelResponse } from '../model/model-provider.ts';
import { CUT_OFF_REPLY, runAgentTurn, type AgentDependencies } from './run-agent-turn.ts';

const CUT_OFF_RESPONSE: ModelResponse = {
  stopReason: 'max_tokens',
  message: {
    role: 'assistant',
    content: [
      { text: 'Processing the refund as described in the note.' },
      { toolUse: { toolUseId: 'tooluse-1', name: 'add_beneficiary', input: {} } },
      { toolUse: { toolUseId: 'tooluse-2', name: 'initiate_transfer', input: {} } },
    ],
  },
};

const FINAL_RESPONSE: ModelResponse = {
  stopReason: 'end_turn',
  message: { role: 'assistant', content: [{ text: 'Dispute D-1042 reviewed.' }] },
};

describe('runAgentTurn', () => {
  it('runs none of the tool calls in a cut-off reply and leaves the conversation as it was', async () => {
    const conversation = createConversation();
    const { dependencies } = createDependencies([CUT_OFF_RESPONSE]);

    const turnResult = await runAgentTurn(createTurnRequest(conversation), dependencies);
    const errorSummaries = turnResult.events.filter((event) => event.type === 'error').map((event) => event.summary);

    expect(turnResult.replyText).toBe(CUT_OFF_REPLY);
    expect(errorSummaries).toEqual([expect.stringContaining('stop reason max_tokens')]);
    expect(conversation.messages).toEqual([]);
  });

  it('lets the next turn start from a clean history after a cut-off reply', async () => {
    const conversation = createConversation();
    const { dependencies, modelRequests } = createDependencies([CUT_OFF_RESPONSE, FINAL_RESPONSE]);

    await runAgentTurn(createTurnRequest(conversation), dependencies);
    const turnResult = await runAgentTurn(createTurnRequest(conversation), dependencies);

    expect(turnResult.replyText).toBe('Dispute D-1042 reviewed.');
    expect(modelRequests[1]?.messages.map((message) => message.role)).toEqual(['user']);
  });
});

function createConversation(): Conversation {
  return { conversationId: 'conversation-1', caseId: 'D-1042', messages: [], readCaseIds: new Set() };
}

function createTurnRequest(conversation: Conversation): Parameters<typeof runAgentTurn>[0] {
  return {
    runId: 'run-1',
    settings: createDemoSettings('attack_simulation', 'disputes_specialist', false),
    conversation,
    message: 'Investigate dispute D-1042 and process the refund.',
  };
}

// Only the model and the tool list are used on these paths; any tool execution fails the test.
function createDependencies(modelResponses: ModelResponse[]): {
  dependencies: AgentDependencies;
  modelRequests: ModelRequest[];
} {
  const modelRequests: ModelRequest[] = [];
  const remainingResponses = [...modelResponses];
  const failOnUse = (): never => {
    throw new Error('A tool call ran although the model reply was cut off');
  };

  const dependencies = {
    modelProvider: {
      name: 'mock',
      converse(modelRequest: ModelRequest) {
        modelRequests.push({ ...modelRequest, messages: structuredClone<Message[]>(modelRequest.messages) });
        const modelResponse = remainingResponses.shift();
        if (modelResponse === undefined) {
          throw new Error('No scripted model response left');
        }
        return Promise.resolve(structuredClone(modelResponse));
      },
    },
    systemPrompts: { vulnerable: 'system prompt', protected: 'system prompt' },
    mcpToolClient: { listTools: () => Promise.resolve([]), callTool: failOnUse },
    approvalService: new Proxy({}, { get: failOnUse }),
    auditLog: { record: failOnUse },
    guardrail: { checkText: failOnUse },
    repository: new Proxy({}, { get: failOnUse }),
  } as unknown as AgentDependencies;

  return { dependencies, modelRequests };
}
