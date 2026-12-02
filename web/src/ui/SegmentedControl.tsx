/** @file A row of mutually exclusive options, used for the scenario and receipt view switches. */
import type { ReactElement } from 'react';
import { joinClassNames } from './join-class-names.ts';
import styles from './ui.module.css';

export interface SegmentOption<OptionValue extends string> {
  value: OptionValue;
  label: string;
  description?: string;
}

interface SegmentedControlProps<OptionValue extends string> {
  label: string;
  options: readonly SegmentOption<OptionValue>[];
  selectedValue: OptionValue;
  onSelect: (selectedValue: OptionValue) => void;
  isOnDarkBackground?: boolean;
}

export function SegmentedControl<OptionValue extends string>({
  label,
  options,
  selectedValue,
  onSelect,
  isOnDarkBackground = false,
}: SegmentedControlProps<OptionValue>): ReactElement {
  const containerClassName = joinClassNames(styles.segmentedControl, isOnDarkBackground && styles.onDark);

  return (
    <div className={containerClassName} role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const isSelected = option.value === selectedValue;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            title={option.description}
            className={joinClassNames(styles.segment, isSelected && styles.segmentSelected)}
            onClick={() => {
              onSelect(option.value);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
