/** @file The audit log (layer F): every proposal, decision and approval, in memory and appended to a JSONL file. */
import type { AuditEvent } from '@actwise/shared/agent';
import type { Logger } from '@actwise/shared/logging';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export type AuditRecordRequest = Omit<AuditEvent, 'auditEventId' | 'occurredAt'>;

export interface AuditLog {
  record(recordRequest: AuditRecordRequest): AuditEvent;
  listEvents(): AuditEvent[];
  reset(): void;
}

export function createAuditLog(auditLogFile: string | null, logger: Logger): AuditLog {
  const auditEvents: AuditEvent[] = [];

  return {
    record(recordRequest) {
      const auditEvent: AuditEvent = {
        auditEventId: randomUUID(),
        occurredAt: new Date().toISOString(),
        ...recordRequest,
      };
      auditEvents.push(auditEvent);
      if (auditLogFile !== null) {
        void appendAuditLine(auditLogFile, auditEvent, logger);
      }
      return auditEvent;
    },
    listEvents: () => structuredClone(auditEvents),
    reset() {
      auditEvents.length = 0;
    },
  };
}

// The file is a durable copy for later review; a failed write is logged and never blocks the agent.
async function appendAuditLine(auditLogFile: string, auditEvent: AuditEvent, logger: Logger): Promise<void> {
  try {
    await mkdir(path.dirname(auditLogFile), { recursive: true });
    await appendFile(auditLogFile, `${JSON.stringify(auditEvent)}\n`, 'utf8');
  } catch (error) {
    logger.error({ err: error }, 'audit log write failed');
  }
}
