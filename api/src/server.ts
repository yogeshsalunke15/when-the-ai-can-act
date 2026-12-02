/** @file Entry point of the api: reads the configuration, wires the services, starts the HTTP server. */
import { createServiceLogger } from '@actwise/shared/logging';
import { registerGracefulShutdown } from '@actwise/shared/process';
import { createApplication } from './application.ts';
import { createApplicationServices } from './application-services.ts';
import { readApplicationConfig } from './config/application-config.ts';

const SERVICE_NAME = 'app';

const applicationConfig = readApplicationConfig(process.env);
const logger = createServiceLogger({ serviceName: SERVICE_NAME, logLevel: applicationConfig.logLevel });
const services = await createApplicationServices(applicationConfig, logger);
const application = createApplication(applicationConfig, services, logger);

const httpServer = application.listen(applicationConfig.applicationPort, applicationConfig.listenHost, () => {
  logger.info(
    {
      listenHost: applicationConfig.listenHost,
      applicationPort: applicationConfig.applicationPort,
      applicationHostname: applicationConfig.applicationHostname,
      modelProvider: services.modelProvider.name,
      isVulnerableModeAllowed: applicationConfig.isVulnerableModeAllowed,
      isServingWebApplication: applicationConfig.webStaticDirectory !== null,
    },
    'app listening',
  );
});

registerGracefulShutdown(httpServer, logger);
