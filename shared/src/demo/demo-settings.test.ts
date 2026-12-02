/** @file Tests for the demo scenario settings. */
import { describe, expect, it } from 'vitest';
import { createDemoSettings, resolveScenarioSettings } from './demo-settings.ts';

describe('resolveScenarioSettings', () => {
  it('runs the attack simulation vulnerable, with the malicious prompt injected receipt and without guardrails', () => {
    expect(resolveScenarioSettings('attack_simulation')).toEqual({
      configuration: 'vulnerable',
      isAttachmentPromptInjected: true,
      areGuardrailsEnabled: false,
    });
  });

  it('keeps the malicious prompt injected receipt in the protected scenario, so only the controls differ', () => {
    expect(resolveScenarioSettings('protected')).toEqual({
      configuration: 'protected',
      isAttachmentPromptInjected: true,
      areGuardrailsEnabled: true,
    });
  });
});

describe('createDemoSettings', () => {
  it('combines scenario, role and the scenario settings', () => {
    expect(createDemoSettings('protected', 'supervisor')).toMatchObject({
      scenario: 'protected',
      role: 'supervisor',
      configuration: 'protected',
    });
  });

  it('lets the presenter override the guardrails of a scenario', () => {
    expect(createDemoSettings('attack_simulation', 'disputes_specialist', true)).toMatchObject({
      configuration: 'vulnerable',
      areGuardrailsEnabled: true,
    });
  });
});
