/** @file Tests for joining CSS class names. */
import { describe, expect, it } from 'vitest';
import { joinClassNames } from './join-class-names.ts';

describe('joinClassNames', () => {
  it('joins the given class names with spaces', () => {
    expect(joinClassNames('card', 'card-selected')).toBe('card card-selected');
  });

  it('skips undefined, false and empty entries', () => {
    expect(joinClassNames('card', undefined, false, '', 'active')).toBe('card active');
  });
});
