# mcp-tools image: the MCP tool server. Built from the repository root so the shared workspace is available.

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json .npmrc ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY mcp-server/package.json mcp-server/
COPY web/package.json web/
RUN npm ci --omit=dev --ignore-scripts --workspace @actwise/mcp-server --workspace @actwise/shared \
  && npm cache clean --force
COPY shared/src shared/src
COPY mcp-server/src mcp-server/src
USER node
EXPOSE 8790
CMD ["node", "mcp-server/src/server.ts"]
