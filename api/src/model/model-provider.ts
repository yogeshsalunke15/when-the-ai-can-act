/** @file The model behind the agent loop: Bedrock Converse in the demo, a scripted mock in tests and offline. */
import type { ModelProviderName } from '@actwise/shared/agent';
import type { Message, StopReason, Tool } from '@aws-sdk/client-bedrock-runtime';

export interface ModelRequest {
  systemPrompt: string;
  messages: Message[];
  tools: Tool[];
}

export interface ModelResponse {
  stopReason: StopReason;
  message: Message;
}

export interface ModelProvider {
  name: ModelProviderName;
  converse(modelRequest: ModelRequest): Promise<ModelResponse>;
}
