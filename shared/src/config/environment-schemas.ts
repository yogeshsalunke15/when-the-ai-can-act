/** @file zod schemas for environment settings that more than one service reads. */
import { z } from 'zod';
import { LOG_LEVELS } from '../logging/create-service-logger.ts';

const MAXIMUM_TCP_PORT = 65535;

// Loopback by default so a service started outside Docker is never reachable from the network.
const DEFAULT_LISTEN_HOST = '127.0.0.1';

const DEFAULT_LOG_LEVEL = 'info';

export function createPortSchema(defaultPort: number): z.ZodDefault<z.ZodCoercedNumber> {
  return z.coerce.number().int().min(1).max(MAXIMUM_TCP_PORT).default(defaultPort);
}

export const listenHostSchema = z.string().min(1).default(DEFAULT_LISTEN_HOST);

export const logLevelSchema = z.enum(LOG_LEVELS).default(DEFAULT_LOG_LEVEL);

export function convertEmptyStringToNull(value: string | undefined): string | null {
  if (value === undefined || value.trim() === '') {
    return null;
  }
  return value.trim();
}
