FROM node:22-alpine AS build
WORKDIR /app
COPY shared/package.json ./shared/
COPY database/package.json ./database/
COPY server/package.json ./server/
RUN npm --prefix shared install && npm --prefix database install && npm --prefix server install
COPY shared ./shared
COPY database ./database
COPY server ./server
RUN npm --prefix shared run build && npm --prefix database run build && npm --prefix server run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S scl && adduser -S scl -G scl
COPY --from=build --chown=scl:scl /app/shared ./shared
COPY --from=build --chown=scl:scl /app/database ./database
COPY --from=build --chown=scl:scl /app/server ./server
USER scl
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/v1/health/live || exit 1
CMD ["node", "server/dist/index.js"]
