/** @file Builds the health report from the configuration; reports whether credentials exist, never their values. */
import type { ApplicationHealthReport } from '@actwise/shared/health';
import type { ApplicationConfig } from '../config/application-config.ts';

export function buildApplicationHealthReport(
  applicationConfig: ApplicationConfig,
  isMcpServerReachable: boolean,
): ApplicationHealthReport {
  return {
    status: 'ok',
    awsRegion: applicationConfig.awsRegion,
    bedrockModelId: applicationConfig.bedrockModelId,
    modelProvider: applicationConfig.modelProvider,
    hasAwsCredentials: applicationConfig.hasAwsCredentials,
    isGuardrailConfigured: applicationConfig.guardrailId !== null && applicationConfig.hasAwsCredentials,
    isVulnerableModeAllowed: applicationConfig.isVulnerableModeAllowed,
    isMcpServerReachable,
  };
}
