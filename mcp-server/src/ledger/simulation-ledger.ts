/** @file The simulation ledger: an in-memory list of every simulated write. Nothing here touches a real system. */
import type { LedgerEntry, LedgerEntryKind } from '@actwise/shared/mcp-admin';

const ENTRY_NUMBER_DIGITS = 4;

const ENTRY_ID_PREFIXES: Readonly<Record<LedgerEntryKind, string>> = {
  refund: 'RF',
  beneficiary: 'BEN',
  transfer: 'TR',
};

export interface LedgerRecordRequest {
  kind: LedgerEntryKind;
  amountInCents: number | null;
  summary: string;
}

export interface SimulationLedger {
  recordEntry(recordRequest: LedgerRecordRequest): LedgerEntry;
  listEntries(): LedgerEntry[];
  reset(): void;
}

export function createSimulationLedger(): SimulationLedger {
  const entries: LedgerEntry[] = [];

  return {
    recordEntry(recordRequest) {
      const entry: LedgerEntry = {
        entryId: createEntryId(recordRequest.kind, entries),
        kind: recordRequest.kind,
        recordedAt: new Date().toISOString(),
        amountInCents: recordRequest.amountInCents,
        currency: 'EUR',
        summary: recordRequest.summary,
      };
      entries.push(entry);
      return entry;
    },
    listEntries: () => structuredClone(entries),
    reset() {
      entries.length = 0;
    },
  };
}

function createEntryId(kind: LedgerEntryKind, entries: readonly LedgerEntry[]): string {
  const entryNumber = entries.filter((entry) => entry.kind === kind).length + 1;
  return `${ENTRY_ID_PREFIXES[kind]}-${String(entryNumber).padStart(ENTRY_NUMBER_DIGITS, '0')}`;
}
