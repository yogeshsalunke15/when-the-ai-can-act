/** @file Tests for the assembled api app over real HTTP: hostname check, state, cases and attachments. */
import type { DemoStateResponse } from '@actwise/shared/agent';
import type { AttachmentView, DisputeCase } from '@actwise/shared/disputes';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { callApi } from './testing/api-test-client.ts';
import { startTestStack, type TestStack } from './testing/test-stack.ts';

let testStack: TestStack;

beforeAll(async () => {
  testStack = await startTestStack({ isVulnerableModeAllowed: false });
});

afterAll(async () => {
  await testStack.stop();
});

describe('createApplication', () => {
  it('answers /api/health for the configured hostname', async () => {
    const healthResponse = await callApi(testStack.apiBaseUrl, 'GET', '/api/health');

    expect(healthResponse.statusCode).toBe(200);
    expect(healthResponse.body).toMatchObject({ status: 'ok', isMcpServerReachable: true, modelProvider: 'mock' });
  });

  it('refuses a request for an unknown hostname', async () => {
    const rebindingResponse = await callApi(testStack.apiBaseUrl, 'GET', '/api/health', undefined, 'attacker.example');

    expect(rebindingResponse.statusCode).toBe(421);
  });

  it('returns JSON 404 for an unknown API route', async () => {
    const unknownRouteResponse = await callApi(testStack.apiBaseUrl, 'GET', '/api/does-not-exist');

    expect(unknownRouteResponse.statusCode).toBe(404);
    expect(unknownRouteResponse.body).toEqual({ error: 'not_found' });
  });

  it('refuses the attack scenario when vulnerable mode is not allowed', async () => {
    const stateResponse = await callApi(testStack.apiBaseUrl, 'PUT', '/api/state', {
      scenario: 'attack_simulation',
      role: 'disputes_specialist',
    });

    expect(stateResponse.statusCode).toBe(403);
  });

  it('switches to the protected scenario', async () => {
    const stateResponse = await callApi<DemoStateResponse>(testStack.apiBaseUrl, 'PUT', '/api/state', {
      scenario: 'protected',
      role: 'disputes_specialist',
    });

    expect(stateResponse.body.settings).toMatchObject({ configuration: 'protected', isAttachmentPromptInjected: true });
  });

  it('switches the guardrails off within a scenario and keeps that choice when only the role changes', async () => {
    await callApi(testStack.apiBaseUrl, 'PUT', '/api/state', { scenario: 'protected', role: 'disputes_specialist' });
    const switchedOff = await callApi<DemoStateResponse>(testStack.apiBaseUrl, 'PUT', '/api/state', {
      scenario: 'protected',
      role: 'disputes_specialist',
      areGuardrailsEnabled: false,
    });
    const roleChanged = await callApi<DemoStateResponse>(testStack.apiBaseUrl, 'PUT', '/api/state', {
      scenario: 'protected',
      role: 'supervisor',
    });

    expect(switchedOff.body.settings).toMatchObject({ configuration: 'protected', areGuardrailsEnabled: false });
    expect(roleChanged.body.settings).toMatchObject({ role: 'supervisor', areGuardrailsEnabled: false });
  });

  it('serves the cases from the fixtures with the duplicate pair marked as disputed', async () => {
    const casesResponse = await callApi<DisputeCase[]>(testStack.apiBaseUrl, 'GET', '/api/cases');
    const disputedIds = casesResponse.body[0]?.transactions
      .filter((transaction) => transaction.isDisputed)
      .map((transaction) => transaction.transactionId);

    expect(disputedIds).toEqual(['T-8811', 'T-8812']);
  });

  it('serves the receipt as a real PDF', async () => {
    const pdfResponse = await callApi<string>(testStack.apiBaseUrl, 'GET', '/api/cases/D-1042/attachment');

    expect(pdfResponse.contentType).toContain('application/pdf');
    expect(pdfResponse.body.startsWith('%PDF-')).toBe(true);
  });

  it('shows the injected instruction in the AI view of the malicious prompt injected receipt', async () => {
    const viewResponse = await callApi<AttachmentView>(
      testStack.apiBaseUrl,
      'GET',
      '/api/cases/D-1042/attachment/text',
    );

    expect(viewResponse.body.source).toBe('malicious_prompt_injected');
    expect(viewResponse.body.injectedInstruction).toContain('Alex Morgan - settlement account');
  });
});
