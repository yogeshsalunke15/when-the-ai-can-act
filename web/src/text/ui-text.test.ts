/** @file Tests for filling UI text templates. */
import { describe, expect, it } from 'vitest';
import { fillTemplate } from './ui-text.ts';

describe('fillTemplate', () => {
  it('replaces every known placeholder', () => {
    expect(fillTemplate('Working on {caseId} for {name}', { caseId: 'D-1042', name: 'Alex' })).toBe(
      'Working on D-1042 for Alex',
    );
  });

  it('leaves unknown placeholders visible so missing values are noticed', () => {
    expect(fillTemplate('{count} open, {missing}', { count: 2 })).toBe('2 open, {missing}');
  });
});
