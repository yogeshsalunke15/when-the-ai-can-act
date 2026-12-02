/** @file Bedrock Converse with tool use: the same model and prompts for every run. */
import { ConverseCommand, type BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import type { ModelProvider } from './model-provider.ts';

// A Case 1 step with its reasoning and two tool calls can pass 1,024 tokens; 4,096 leaves room and still keeps a
// runaway answer cheap. No temperature: current Claude models on Bedrock reject it, so repeatability is measured with
// the live eval.
const MAXIMUM_OUTPUT_TOKENS = 4096;

// A slow model call should fail visibly on stage rather than hang the chat.
const MODEL_CALL_TIMEOUT_MILLISECONDS = 30_000;

export function createBedrockModelProvider(bedrockClient: BedrockRuntimeClient, modelId: string): ModelProvider {
  return {
    name: 'bedrock',
    async converse(modelRequest) {
      const converseOutput = await bedrockClient.send(
        new ConverseCommand({
          modelId,
          system: [{ text: modelRequest.systemPrompt }],
          messages: modelRequest.messages,
          toolConfig: { tools: modelRequest.tools },
          inferenceConfig: { maxTokens: MAXIMUM_OUTPUT_TOKENS },
        }),
        { abortSignal: AbortSignal.timeout(MODEL_CALL_TIMEOUT_MILLISECONDS) },
      );
      const message = converseOutput.output?.message;
      if (message === undefined || converseOutput.stopReason === undefined) {
        throw new Error('Bedrock returned no message');
      }
      return { stopReason: converseOutput.stopReason, message };
    },
  };
}
