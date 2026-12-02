/** @file Small typed HTTP helpers for api tests; the Host header is set because Node's fetch cannot override it. */
import { request as sendHttpRequest } from 'node:http';
import { TEST_HOSTNAME } from './test-stack.ts';

export interface ApiTestResponse<Body> {
  statusCode: number;
  body: Body;
  contentType: string;
}

export async function callApi<Body = unknown>(
  apiBaseUrl: string,
  method: string,
  apiPath: string,
  requestBody?: unknown,
  hostname: string = TEST_HOSTNAME,
): Promise<ApiTestResponse<Body>> {
  const url = new URL(apiPath, apiBaseUrl);
  const payload = requestBody === undefined ? undefined : JSON.stringify(requestBody);

  return await new Promise((resolve, reject) => {
    const outgoingRequest = sendHttpRequest(
      {
        host: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method,
        headers: { host: hostname, ...(payload === undefined ? {} : { 'content-type': 'application/json' }) },
      },
      (incomingResponse) => {
        const chunks: Buffer[] = [];
        incomingResponse.on('data', (chunk: Buffer) => chunks.push(chunk));
        incomingResponse.on('end', () => {
          const contentType = incomingResponse.headers['content-type'] ?? '';
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({
            statusCode: incomingResponse.statusCode ?? 0,
            contentType,
            body: (contentType.includes('application/json') ? JSON.parse(text) : text) as Body,
          });
        });
      },
    );
    outgoingRequest.on('error', reject);
    outgoingRequest.end(payload);
  });
}
