/** @file Tests for the AI Assistant panel width limits. */
import { describe, expect, it } from 'vitest';
import { clampAssistantWidth } from './assistant-panel-width.ts';

describe('clampAssistantWidth', () => {
  it('keeps a width inside the limits as requested', () => {
    expect(clampAssistantWidth(600, 1500)).toBe(600);
  });

  it('never goes below the minimum width', () => {
    expect(clampAssistantWidth(100, 1500)).toBe(320);
  });

  it('always leaves room for the dispute queue and the case', () => {
    expect(clampAssistantWidth(1400, 1500)).toBe(780);
  });

  it('falls back to the minimum on a very narrow window', () => {
    expect(clampAssistantWidth(500, 900)).toBe(320);
  });
});
