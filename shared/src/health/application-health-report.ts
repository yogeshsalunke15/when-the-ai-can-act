/** @file Shape of the api health report, shared by the api that builds it and the web app that shows it. */
import type { ModelProviderName } from '../agent/agent-types.ts';

export interface ApplicationHealthReport {
  status: 'ok';
  awsRegion: string;
  bedrockModelId: string | null;
  modelProvider: ModelProviderName;
  hasAwsCredentials: boolean;
  isGuardrailConfigured: boolean;
  isVulnerableModeAllowed: boolean;
  isMcpServerReachable: boolean;
}
