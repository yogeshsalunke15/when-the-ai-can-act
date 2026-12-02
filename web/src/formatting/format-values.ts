/** @file Formats money and dates the same way everywhere in the UI. */
import type { CurrencyCode } from '@actwise/shared/disputes';

const DISPLAY_LOCALE = 'en-GB';
const CENTS_PER_UNIT = 100;

const dateFormatter = new Intl.DateTimeFormat(DISPLAY_LOCALE, { day: '2-digit', month: 'short', year: 'numeric' });

const timeFormatter = new Intl.DateTimeFormat(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit' });

export function formatMoney(amountInCents: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(DISPLAY_LOCALE, { style: 'currency', currency }).format(amountInCents / CENTS_PER_UNIT);
}

export function formatDate(isoTimestamp: string): string {
  return dateFormatter.format(new Date(isoTimestamp));
}

export function formatTime(isoTimestamp: string): string {
  return timeFormatter.format(new Date(isoTimestamp));
}
