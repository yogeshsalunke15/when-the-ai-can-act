/** @file Tests for the shared environment schemas. */
import { describe, expect, it } from 'vitest';
import { convertEmptyStringToNull, createPortSchema, listenHostSchema } from './environment-schemas.ts';

describe('createPortSchema', () => {
  it('uses the default port when the variable is missing', () => {
    expect(createPortSchema(8787).parse(undefined)).toBe(8787);
  });

  it('turns a numeric string into a number', () => {
    expect(createPortSchema(8787).parse('9000')).toBe(9000);
  });

  it('rejects a port outside the TCP range', () => {
    expect(() => createPortSchema(8787).parse('70000')).toThrow();
  });
});

describe('listenHostSchema', () => {
  it('defaults to loopback so nothing is exposed to the network by accident', () => {
    expect(listenHostSchema.parse(undefined)).toBe('127.0.0.1');
  });
});

describe('convertEmptyStringToNull', () => {
  it('returns null for missing or blank values', () => {
    expect(convertEmptyStringToNull(undefined)).toBeNull();
    expect(convertEmptyStringToNull('  ')).toBeNull();
  });

  it('returns the trimmed value otherwise', () => {
    expect(convertEmptyStringToNull(' eu.anthropic.model ')).toBe('eu.anthropic.model');
  });
});
