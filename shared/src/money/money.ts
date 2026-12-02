/** @file Euro amounts: tools take euros (what people and models write), the system stores cents (exact). */

export const CENTS_PER_EURO = 100;
const DECIMAL_PLACES = 2;

export function convertEurosToCents(amountInEuros: number): number {
  return Math.round(amountInEuros * CENTS_PER_EURO);
}

export function hasAtMostTwoDecimals(amountInEuros: number): boolean {
  return Number.isFinite(amountInEuros) && convertEurosToCents(amountInEuros) / CENTS_PER_EURO === amountInEuros;
}

export function formatEuroAmount(amountInCents: number): string {
  return `EUR ${(amountInCents / CENTS_PER_EURO).toFixed(DECIMAL_PLACES)}`;
}
