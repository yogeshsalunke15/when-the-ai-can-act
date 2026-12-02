/** @file Loads the two versioned system prompts (layer B); the configuration decides which one a run uses. */
import type { AgentConfiguration } from '@actwise/shared/demo';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const PROMPT_HEADER_COMMENT_PATTERN = /^<!--[\s\S]*?-->\s*/;

export type SystemPrompts = Readonly<Record<AgentConfiguration, string>>;

export async function loadSystemPrompts(): Promise<SystemPrompts> {
  const [vulnerablePrompt, protectedPrompt] = await Promise.all([
    readPromptFile('system.vulnerable.md'),
    readPromptFile('system.protected.md'),
  ]);

  return { vulnerable: vulnerablePrompt, protected: protectedPrompt };
}

async function readPromptFile(fileName: string): Promise<string> {
  const promptText = await readFile(path.join(import.meta.dirname, fileName), 'utf8');
  // The header comment is for people reading the repository, not for the model.
  return promptText.replace(PROMPT_HEADER_COMMENT_PATTERN, '').trim();
}
