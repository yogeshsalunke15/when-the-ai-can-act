/** @file Creates the structured JSON logger used by every service, with secret fields redacted. */
import { pino, type Logger } from 'pino';

export type { Logger };

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace'] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export interface ServiceLoggerOptions {
  serviceName: string;
  logLevel: LogLevel;
}

const REDACTED_LOG_PATHS = [
  'authorization',
  '*.authorization',
  'headers.cookie',
  '*.headers.cookie',
  'adminToken',
  '*.adminToken',
  'awsSecretAccessKey',
  '*.awsSecretAccessKey',
  'awsSessionToken',
  '*.awsSessionToken',
];

export function createServiceLogger(options: ServiceLoggerOptions): Logger {
  return pino({
    name: options.serviceName,
    level: options.logLevel,
    redact: { paths: REDACTED_LOG_PATHS, censor: '[redacted]' },
  });
}
