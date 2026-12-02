/** @file Assembles the api Express app: hostname check, API routes, web app, fallbacks. */
import { createUnexpectedErrorHandler, handleUnknownRoute } from '@actwise/shared/http-handlers';
import type { Logger } from '@actwise/shared/logging';
import express, { type Express } from 'express';
import { createChatRouter } from './agent/chat-routes.ts';
import type { ApplicationServices } from './application-services.ts';
import { createApprovalRouter } from './approvals/approval-routes.ts';
import { createAuditRouter } from './audit/audit-routes.ts';
import { createCaseRouter } from './cases/case-routes.ts';
import type { ApplicationConfig } from './config/application-config.ts';
import { createDemoRouter } from './demo/demo-routes.ts';
import { createHealthRouter } from './health/health-routes.ts';
import { restrictToAllowedHostnames } from './security/restrict-to-allowed-hostnames.ts';
import { createWebApplicationRouter } from './web/web-application-routes.ts';

export function createApplication(
  applicationConfig: ApplicationConfig,
  services: ApplicationServices,
  logger: Logger,
): Express {
  const application = express();

  application.disable('x-powered-by');
  application.use(restrictToAllowedHostnames(applicationConfig.allowedHostnames));
  application.use(createHealthRouter(applicationConfig));
  application.use(createDemoRouter(services, applicationConfig.isVulnerableModeAllowed));
  application.use(createCaseRouter(services));
  application.use(createChatRouter(services, logger));
  application.use(createApprovalRouter(services));
  application.use(createAuditRouter(services));
  if (applicationConfig.webStaticDirectory !== null) {
    application.use(createWebApplicationRouter(applicationConfig.webStaticDirectory));
  }
  application.use(handleUnknownRoute);
  application.use(createUnexpectedErrorHandler(logger));

  return application;
}
