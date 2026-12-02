# app image: builds the web app, then runs the api, which also serves the built web files.

FROM node:26-alpine AS workspace-dependencies
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY mcp-server/package.json mcp-server/
COPY web/package.json web/
RUN npm ci

FROM workspace-dependencies AS web-build
COPY tsconfig.base.json ./
COPY shared/src shared/src
COPY web web
RUN npm run build --workspace @actwise/web

FROM node:26-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json .npmrc ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY mcp-server/package.json mcp-server/
COPY web/package.json web/
RUN npm ci --omit=dev --ignore-scripts --workspace @actwise/api --workspace @actwise/shared \
  && npm cache clean --force
COPY shared/src shared/src
COPY api/src api/src
COPY --from=web-build /app/web/dist web/dist
ENV WEB_STATIC_DIRECTORY=/app/web/dist
USER node
EXPOSE 8787
CMD ["node", "api/src/server.ts"]
