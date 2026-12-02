/** @file Top bar: brand, the presenter's scenario switch, the guardrails switch and the Assistant button. */
import { DEMO_SCENARIOS, type DemoScenario } from '@actwise/shared/demo';
import { ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import type { ReactElement } from 'react';
import { UI_TEXT } from '../text/ui-text.ts';
import { joinClassNames } from '../ui/join-class-names.ts';
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl.tsx';
import styles from './header.module.css';

const SCENARIO_OPTIONS: readonly SegmentOption<DemoScenario>[] = DEMO_SCENARIOS.map((scenario) => ({
  value: scenario,
  label: UI_TEXT.scenarioNames[scenario],
  description: UI_TEXT.scenarioDescriptions[scenario],
}));

export type GuardrailsState = 'on' | 'off' | 'not_set_up';

const GUARDRAILS_LABELS: Readonly<Record<GuardrailsState, string>> = {
  on: UI_TEXT.header.guardrailsOn,
  off: UI_TEXT.header.guardrailsOff,
  not_set_up: UI_TEXT.header.guardrailsNotSetUp,
};

interface AppHeaderProps {
  scenario: DemoScenario;
  isVulnerableConfiguration: boolean;
  guardrailsState: GuardrailsState;
  canSwitchGuardrails: boolean;
  isAssistantOpen: boolean;
  onScenarioChange: (scenario: DemoScenario) => void;
  onGuardrailsSwitch: () => void;
  onOpenAssistant: () => void;
}

export function AppHeader({
  scenario,
  isVulnerableConfiguration,
  guardrailsState,
  canSwitchGuardrails,
  isAssistantOpen,
  onScenarioChange,
  onGuardrailsSwitch,
  onOpenAssistant,
}: AppHeaderProps): ReactElement {
  const guardrailsClassName = joinClassNames(
    styles.statusBadge,
    guardrailsState === 'on' && styles.statusSafe,
    guardrailsState === 'off' && styles.statusDanger,
    guardrailsState === 'not_set_up' && styles.statusCaution,
  );

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <div className={styles.brandMark}>
          <ShieldCheck size={19} aria-hidden />
        </div>
        <div>
          <div className={styles.brandName}>{UI_TEXT.brand.name}</div>
          <div className={styles.brandTagline}>{UI_TEXT.brand.tagline}</div>
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.controlGroup}>
          <SegmentedControl
            label={UI_TEXT.header.scenarioLabel}
            options={SCENARIO_OPTIONS}
            selectedValue={scenario}
            onSelect={onScenarioChange}
            isOnDarkBackground
          />
        </div>
        {isVulnerableConfiguration && (
          <span className={joinClassNames(styles.statusBadge, styles.statusDanger)} role="status">
            <ShieldAlert size={13} aria-hidden />
            {UI_TEXT.header.modeVulnerable}
          </span>
        )}
        {canSwitchGuardrails ? (
          <div className={styles.controlGroup}>
            <span className={styles.controlLabel} id="guardrails-switch-label">
              {UI_TEXT.header.guardrailsLabel}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={guardrailsState === 'on'}
              aria-labelledby="guardrails-switch-label"
              title={UI_TEXT.header.guardrailsSwitchHint}
              className={joinClassNames(styles.toggle, guardrailsState === 'on' ? styles.toggleOn : styles.toggleOff)}
              onClick={onGuardrailsSwitch}
            >
              <span className={styles.toggleTrack} aria-hidden>
                <span className={styles.toggleThumb} />
              </span>
              {guardrailsState === 'on' ? UI_TEXT.header.switchOn : UI_TEXT.header.switchOff}
            </button>
          </div>
        ) : (
          <span className={guardrailsClassName}>
            <ShieldCheck size={13} aria-hidden />
            {GUARDRAILS_LABELS[guardrailsState]}
          </span>
        )}
        {!isAssistantOpen && (
          <button type="button" className={styles.assistantButton} onClick={onOpenAssistant}>
            <Sparkles size={15} aria-hidden />
            {UI_TEXT.header.openAssistant}
          </button>
        )}
        <div className={styles.avatar} aria-hidden>
          YSA
        </div>
      </div>
    </header>
  );
}
