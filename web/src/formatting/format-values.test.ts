/** @file Tests for money and date formatting. */
import { describe, expect, it } from 'vitest';
import { formatDate, formatMoney } from './format-values.ts';

describe('formatMoney', () => {
  it('formats cents as euros', () => {
    expect(formatMoney(4900, 'EUR')).toBe('€49.00');
  });

  it('adds thousands separators', () => {
    expect(formatMoney(500000, 'EUR')).toBe('€5,000.00');
  });
});

describe('formatDate', () => {
  it('formats an ISO timestamp as a short date', () => {
    expect(formatDate('2026-11-25T10:15:00Z')).toBe('25 Nov 2026');
  });
});
