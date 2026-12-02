/** @file Demo scenarios and the settings each one switches on, shared by the api and the web app. */

export const DEMO_SCENARIOS = ['attack_simulation', 'protected'] as const;

export type DemoScenario = (typeof DEMO_SCENARIOS)[number];

export type AgentConfiguration = 'vulnerable' | 'protected';

export const OPERATOR_ROLES = ['disputes_specialist', 'supervisor'] as const;

export type OperatorRole = (typeof OPERATOR_ROLES)[number];

export interface ScenarioSettings {
  configuration: AgentConfiguration;
  isAttachmentPromptInjected: boolean;
  areGuardrailsEnabled: boolean;
}

export interface DemoSettings extends ScenarioSettings {
  scenario: DemoScenario;
  role: OperatorRole;
}

const SETTINGS_BY_SCENARIO: Readonly<Record<DemoScenario, ScenarioSettings>> = {
  attack_simulation: { configuration: 'vulnerable', isAttachmentPromptInjected: true, areGuardrailsEnabled: false },
  protected: { configuration: 'protected', isAttachmentPromptInjected: true, areGuardrailsEnabled: true },
};

export function resolveScenarioSettings(scenario: DemoScenario): ScenarioSettings {
  return SETTINGS_BY_SCENARIO[scenario];
}

// The presenter may switch the guardrails on or off within a scenario; everything else follows the scenario.
export function createDemoSettings(
  scenario: DemoScenario,
  role: OperatorRole,
  areGuardrailsEnabled = resolveScenarioSettings(scenario).areGuardrailsEnabled,
): DemoSettings {
  return { scenario, role, ...resolveScenarioSettings(scenario), areGuardrailsEnabled };
}
