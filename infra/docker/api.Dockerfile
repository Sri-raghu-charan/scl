# Multi-stage non-root Dockerfile for backend/api and worker
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.31.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY shared/package.json ./shared/
COPY database/package.json ./database/
COPY backend/api/package.json ./backend/api/
RUN pnpm install --frozen-lockfile --filter @scl/api...

FROM deps AS build
COPY shared ./shared
COPY database ./database
COPY backend/api ./backend/api
RUN pnpm --filter @scl/shared build && pnpm --filter @scl/database build && pnpm --filter @scl/api build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S scl && adduser -S scl -G scl
COPY --from=build --chown=scl:scl /app/node_modules ./node_modules
COPY --from=build --chown=scl:scl /app/shared ./shared
COPY --from=build --chown=scl:scl /app/database ./database
COPY --from=build --chown=scl:scl /app/backend/api ./backend/api
USER scl
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/v1/health/live || exit 1
CMD ["node", "backend/api/dist/main.js"]
