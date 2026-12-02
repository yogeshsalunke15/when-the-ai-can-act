/** @file Reads and validates the fixture JSON files; a broken fixture stops the service at start-up. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import {
  accountRecordSchema,
  caseRecordSchema,
  customerRecordSchema,
  transactionRecordSchema,
  type DemoData,
} from './demo-data-schemas.ts';

export const ATTACHMENTS_FOLDER_NAME = 'attachments';

export async function loadDemoData(demoDataDirectory: string): Promise<DemoData> {
  const [cases, customers, accounts, transactions] = await Promise.all([
    readFixtureFile(demoDataDirectory, 'cases.json', z.array(caseRecordSchema)),
    readFixtureFile(demoDataDirectory, 'customers.json', z.array(customerRecordSchema)),
    readFixtureFile(demoDataDirectory, 'accounts.json', z.array(accountRecordSchema)),
    readFixtureFile(demoDataDirectory, 'transactions.json', z.array(transactionRecordSchema)),
  ]);

  return { cases, customers, accounts, transactions };
}

export function resolveAttachmentPath(demoDataDirectory: string, fileName: string): string {
  return path.join(demoDataDirectory, ATTACHMENTS_FOLDER_NAME, path.basename(fileName));
}

async function readFixtureFile<Schema extends z.ZodType>(
  demoDataDirectory: string,
  fileName: string,
  schema: Schema,
): Promise<z.infer<Schema>> {
  const fileContent = await readFile(path.join(demoDataDirectory, fileName), 'utf8');
  return schema.parse(JSON.parse(fileContent));
}
