# Multi-stage non-root Dockerfile for Next.js apps (frontend/web and frontend/admin)
ARG APP_NAME=web

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@12.31.0 --activate
WORKDIR /app

FROM base AS deps
ARG APP_NAME
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY shared/package.json ./shared/
COPY frontend/${APP_NAME}/package.json ./frontend/${APP_NAME}/
RUN pnpm install --frozen-lockfile --filter @scl/${APP_NAME}...

FROM deps AS build
ARG APP_NAME
COPY shared ./shared
COPY frontend/${APP_NAME} ./frontend/${APP_NAME}
RUN pnpm --filter @scl/shared build && pnpm --filter @scl/${APP_NAME} build

FROM node:22-alpine AS runtime
ARG APP_NAME
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S scl && adduser -S scl -G scl
COPY --from=build --chown=scl:scl /app/frontend/${APP_NAME}/.next/standalone ./
COPY --from=build --chown=scl:scl /app/frontend/${APP_NAME}/.next/static ./frontend/${APP_NAME}/.next/static
COPY --from=build --chown=scl:scl /app/frontend/${APP_NAME}/public ./frontend/${APP_NAME}/public
USER scl
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV APP_ENTRY=frontend/${APP_NAME}/server.js
CMD ["sh", "-c", "node \"$APP_ENTRY\""]
