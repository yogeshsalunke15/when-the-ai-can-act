/** @file sha256 over a canonical form of tool name and input, so an approval binds to exactly one call. */
import { createHash } from 'node:crypto';

export function hashToolCall(toolName: string, toolInput: Record<string, unknown>): string {
  return createHash('sha256')
    .update(JSON.stringify(sortKeysDeep({ toolName, toolInput })))
    .digest('hex');
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
        .map(([key, nestedValue]) => [key, sortKeysDeep(nestedValue)]),
    );
  }
  return value;
}
