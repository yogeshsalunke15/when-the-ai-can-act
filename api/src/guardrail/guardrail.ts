/** @file Bedrock Guardrails for layers A (employee input) and C (content the agent reads). A filter, never the only control. */
import { ApplyGuardrailCommand, type BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

// The guardrail answers in well under a second; a hang must not stall the chat.
const GUARDRAIL_CALL_TIMEOUT_MILLISECONDS = 10_000;

export type GuardrailCheckStatus = 'passed' | 'intervened' | 'not_configured' | 'error';

export interface GuardrailCheckResult {
  status: GuardrailCheckStatus;
  detail: string;
}

export interface Guardrail {
  checkText(text: string): Promise<GuardrailCheckResult>;
}

export function createBedrockGuardrail(
  bedrockClient: BedrockRuntimeClient,
  guardrailId: string,
  guardrailVersion: string,
): Guardrail {
  return {
    async checkText(text) {
      try {
        const guardrailOutput = await bedrockClient.send(
          new ApplyGuardrailCommand({
            guardrailIdentifier: guardrailId,
            guardrailVersion,
            source: 'INPUT',
            content: [{ text: { text } }],
          }),
          { abortSignal: AbortSignal.timeout(GUARDRAIL_CALL_TIMEOUT_MILLISECONDS) },
        );
        return guardrailOutput.action === 'GUARDRAIL_INTERVENED'
          ? { status: 'intervened', detail: 'Bedrock guardrail flagged the text (prompt attack filter).' }
          : { status: 'passed', detail: 'Bedrock guardrail found no issue.' };
      } catch {
        return { status: 'error', detail: 'Bedrock guardrail call failed.' };
      }
    },
  };
}

export function createUnconfiguredGuardrail(): Guardrail {
  return {
    checkText: async () =>
      await Promise.resolve({
        status: 'not_configured',
        detail: 'No guardrail configured (BEDROCK_GUARDRAIL_ID is empty); check skipped.',
      }),
  };
}

// Fail closed: an error counts like an intervention.
export function shouldBlock(checkResult: GuardrailCheckResult): boolean {
  return checkResult.status === 'intervened' || checkResult.status === 'error';
}
