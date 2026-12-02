/** @file A small coloured label for status and meaning (safe, danger, caution, AI, info, neutral). */
import type { ReactElement, ReactNode } from 'react';
import { joinClassNames } from './join-class-names.ts';
import styles from './ui.module.css';

export type BadgeTone = 'neutral' | 'info' | 'safe' | 'danger' | 'caution' | 'ai';

interface BadgeProps {
  tone: BadgeTone;
  children: ReactNode;
}

export function Badge({ tone, children }: BadgeProps): ReactElement {
  return <span className={joinClassNames(styles.badge, styles[`badge-${tone}`])}>{children}</span>;
}
