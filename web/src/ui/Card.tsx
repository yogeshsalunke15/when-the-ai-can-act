/** @file A content card with a titled header, optional actions and a body. */
import type { LucideIcon } from 'lucide-react';
import { createElement, type ReactElement, type ReactNode } from 'react';
import styles from './ui.module.css';

const TITLE_ICON_SIZE_PIXELS = 16;

interface CardProps {
  title: string;
  titleIcon: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
}

export function Card({ title, titleIcon, actions, children }: CardProps): ReactElement {
  return (
    <section className={styles.card} aria-label={title}>
      <header className={styles.cardHeader}>
        <h2 className={styles.cardTitle}>
          {createElement(titleIcon, {
            size: TITLE_ICON_SIZE_PIXELS,
            className: styles.cardTitleIcon,
            'aria-hidden': true,
          })}
          {title}
        </h2>
        {actions !== undefined && <div className={styles.cardActions}>{actions}</div>}
      </header>
      <div className={styles.cardBody}>{children}</div>
    </section>
  );
}
