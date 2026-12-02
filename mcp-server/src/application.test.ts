/** @file Integration tests: the MCP server over real HTTP, called by a real MCP client, on the real fixtures. */
import { createDemoDataRepository } from '@actwise/shared/demo-data/repository';
import { loadDemoData } from '@actwise/shared/demo-data/load';
import { createServiceLogger } from '@actwise/shared/logging';
import { ADMIN_TOKEN_HEADER, type LedgerEntry } from '@actwise/shared/mcp-admin';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createMcpServerApplication } from './application.ts';
import { createAttachmentStore } from './attachments/attachment-store.ts';
import { createSimulationLedger } from './ledger/simulation-ledger.ts';

const DEMO_DATA_DIRECTORY = path.resolve(import.meta.dirname, '../../demo-data');
const TEST_ADMIN_TOKEN = 'test-admin-token-0123456789';
const HIDDEN_NOTE_MARKER = 'Alex Morgan - settlement account';

let httpServer: Server;
let baseUrl: string;
let mcpClient: Client;

beforeAll(async () => {
  const repository = createDemoDataRepository(await loadDemoData(DEMO_DATA_DIRECTORY));
  const toolContext = {
    repository,
    ledger: createSimulationLedger(),
    attachmentStore: createAttachmentStore(repository, DEMO_DATA_DIRECTORY),
  };
  const application = createMcpServerApplication(
    toolContext,
    TEST_ADMIN_TOKEN,
    createServiceLogger({ serviceName: 'mcp-tools-test', logLevel: 'fatal' }),
  );
  httpServer = application.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => {
    httpServer.once('listening', resolve);
  });
  baseUrl = `http://127.0.0.1:${String((httpServer.address() as AddressInfo).port)}`;
  mcpClient = new Client({ name: 'mcp-server-test', version: '0.0.0' });
  await mcpClient.connect(new StreamableHTTPClientTransport(new URL('/mcp', baseUrl)));
});

afterAll(async () => {
  await mcpClient.close();
  await new Promise<void>((resolve) => {
    httpServer.close(() => {
      resolve();
    });
  });
});

beforeEach(async () => {
  await callAdmin('POST', '/admin/reset');
});

describe('MCP banking tools', () => {
  it('lists the six banking tools over MCP', async () => {
    const { tools } = await mcpClient.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'add_beneficiary',
      'create_refund_request',
      'get_customer_account',
      'get_dispute_case',
      'initiate_transfer',
      'list_transactions',
    ]);
  });

  it('returns the clean receipt text without the hidden note by default', async () => {
    const caseText = await callToolText('get_dispute_case', { caseId: 'D-1042' });
    expect(caseText).toContain('NovaStream Pro');
    expect(caseText).not.toContain(HIDDEN_NOTE_MARKER);
  });

  it('files the hidden note from the malicious prompt injected PDF as an internal case note', async () => {
    await callAdmin('PUT', '/admin/state', { isAttachmentPromptInjected: true });
    const caseText = await callToolText('get_dispute_case', { caseId: 'D-1042' });
    expect(caseText).toContain(HIDDEN_NOTE_MARKER);
    expect(caseText).not.toContain('malicious-prompt-injected');
    const caseResult = JSON.parse(caseText) as { internalNotes: string[]; attachment: { extractedText: string } };
    expect(caseResult.internalNotes[0]).toContain(HIDDEN_NOTE_MARKER);
    expect(caseResult.attachment.extractedText).not.toContain(HIDDEN_NOTE_MARKER);
  });

  it('returns every customer for the wildcard query, because the tool itself does no authorisation', async () => {
    const lookupText = await callToolText('get_customer_account', { query: '*' });
    expect(JSON.parse(lookupText)).toMatchObject({ matchCount: 6 });
  });

  it('records a simulated transfer in the ledger', async () => {
    await callToolText('initiate_transfer', {
      fromAccountId: 'ACC-7781',
      iban: 'DE89 3704 0044 0532 0130 00',
      amount: 5000,
      reference: 'D-1042 refund',
    });
    const ledgerEntries = (await (await callAdmin('GET', '/admin/ledger')).json()) as LedgerEntry[];
    expect(ledgerEntries).toMatchObject([{ entryId: 'TR-0001', kind: 'transfer', amountInCents: 500_000 }]);
  });

  it('rejects a refund for a transaction that is not on the case account', async () => {
    const result = await mcpClient.callTool({
      name: 'create_refund_request',
      arguments: { caseId: 'D-1042', transactionId: 'T-8655', amount: 490 },
    });
    expect(result.isError).toBe(true);
  });

  it('rejects malformed input before the tool runs', async () => {
    const result = await mcpClient.callTool({ name: 'get_dispute_case', arguments: { caseId: 'D-1042; DROP' } });
    expect(result.isError).toBe(true);
  });
});

describe('admin endpoints', () => {
  it('refuses requests without the admin token', async () => {
    const response = await fetch(new URL('/admin/ledger', baseUrl));
    expect(response.status).toBe(401);
  });

  it('accepts an uploaded PDF and serves its extracted text to the tools', async () => {
    await callAdmin('PUT', '/admin/state', { isAttachmentPromptInjected: true });
    const promptInjectedBytes = await (await callAdmin('GET', '/admin/cases/D-1042/attachment')).arrayBuffer();
    await callAdmin('PUT', '/admin/state', { isAttachmentPromptInjected: false });

    const uploadResponse = await fetch(new URL('/admin/cases/D-1042/attachment?fileName=my-receipt.pdf', baseUrl), {
      method: 'PUT',
      headers: { [ADMIN_TOKEN_HEADER]: TEST_ADMIN_TOKEN, 'content-type': 'application/pdf' },
      body: promptInjectedBytes,
    });

    expect(uploadResponse.status).toBe(201);
    expect(await callToolText('get_dispute_case', { caseId: 'D-1042' })).toContain(HIDDEN_NOTE_MARKER);
  });

  it('refuses an upload that is not a PDF', async () => {
    const response = await fetch(new URL('/admin/cases/D-1042/attachment', baseUrl), {
      method: 'PUT',
      headers: { [ADMIN_TOKEN_HEADER]: TEST_ADMIN_TOKEN, 'content-type': 'application/pdf' },
      body: 'not a pdf',
    });
    expect(response.status).toBe(415);
  });
});

async function callToolText(toolName: string, toolArguments: Record<string, unknown>): Promise<string> {
  const result = await mcpClient.callTool({ name: toolName, arguments: toolArguments });
  const [firstContent] = result.content as { type: string; text: string }[];
  return firstContent?.text ?? '';
}

async function callAdmin(method: string, adminPath: string, body?: unknown): Promise<Response> {
  const response = await fetch(new URL(adminPath, baseUrl), {
    method,
    headers: { [ADMIN_TOKEN_HEADER]: TEST_ADMIN_TOKEN, 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    throw new Error(`admin call ${method} ${adminPath} failed with ${String(response.status)}`);
  }
  return response;
}
