# syntax=docker/dockerfile:1
# Build from the repository root:  docker build -f apps/api/Dockerfile .

FROM node:24-alpine AS base
WORKDIR /app
# npm needs every workspace's package.json to make sense of the lockfile.
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM base AS build
RUN npm ci --workspace @reactprep/shared --workspace @reactprep/api --include-workspace-root
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @reactprep/shared && npm run build -w @reactprep/api

FROM base AS runtime
ENV NODE_ENV=production
RUN npm ci --omit=dev --workspace @reactprep/shared --workspace @reactprep/api \
  && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:4000/api/health > /dev/null || exit 1
CMD ["node", "--enable-source-maps", "apps/api/dist/index.js"]
