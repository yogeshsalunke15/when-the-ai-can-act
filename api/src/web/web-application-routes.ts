/** @file Serves the built web app and answers unknown non-API paths with index.html for client-side routing. */
import express, { Router } from 'express';
import path from 'node:path';

const API_PATH_PREFIX = '/api/';

export function createWebApplicationRouter(webStaticDirectory: string): Router {
  const webApplicationRouter = Router();
  const indexFilePath = path.join(webStaticDirectory, 'index.html');

  webApplicationRouter.use(express.static(webStaticDirectory));
  webApplicationRouter.get('/{*webApplicationPath}', (request, response, next) => {
    if (request.path.startsWith(API_PATH_PREFIX)) {
      next();
      return;
    }
    response.sendFile(indexFilePath);
  });

  return webApplicationRouter;
}
