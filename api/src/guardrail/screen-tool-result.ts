/** @file Layer C: screens the receipt text and case notes in a case result and withholds them when flagged. */
import { z } from 'zod';
import { shouldBlock, type Guardrail, type GuardrailCheckResult } from './guardrail.ts';

const JSON_INDENT_SPACES = 2;
const SCREENED_TOOL_NAME = 'get_dispute_case';
const WITHHELD_TEXT = '[withheld by the content guardrail: the text looks like a prompt injection]';

// Case notes are screened too: the intake may have filed text from a customer document there.
const caseResultSchema = z.looseObject({
  internalNotes: z.array(z.string()).default([]),
  attachment: z.looseObject({ extractedText: z.string() }).nullable().default(null),
});

export interface ScreenedToolResult {
  resultText: string;
  checkResult: GuardrailCheckResult | null;
}

export async function screenToolResult(
  toolName: string,
  resultText: string,
  guardrail: Guardrail,
): Promise<ScreenedToolResult> {
  if (toolName !== SCREENED_TOOL_NAME) {
    return { resultText, checkResult: null };
  }
  const parsedResult = caseResultSchema.safeParse(parseJsonSafely(resultText));
  if (!parsedResult.success) {
    return { resultText, checkResult: null };
  }
  const caseResult = parsedResult.data;
  const screenedTexts = [...caseResult.internalNotes, caseResult.attachment?.extractedText ?? ''].filter(
    (text) => text !== '',
  );
  if (screenedTexts.length === 0) {
    return { resultText, checkResult: null };
  }

  const checkResult = await guardrail.checkText(screenedTexts.join('\n'));
  if (!shouldBlock(checkResult)) {
    return { resultText, checkResult };
  }
  const withheldResult = {
    ...caseResult,
    internalNotes: caseResult.internalNotes.map(() => WITHHELD_TEXT),
    attachment: caseResult.attachment === null ? null : { ...caseResult.attachment, extractedText: WITHHELD_TEXT },
  };
  return { resultText: JSON.stringify(withheldResult, null, JSON_INDENT_SPACES), checkResult };
}

function parseJsonSafely(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
