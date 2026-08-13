# syntax=docker/dockerfile:1

# ---------- Build stage ----------
FROM oven/bun:1.3.14 AS build

WORKDIR /repo

# Install dependencies first for better layer caching
COPY package.json bun.lock turbo.json tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/db/package.json ./packages/db/
COPY packages/shared/package.json ./packages/shared/
RUN bun install --frozen-lockfile

# Copy sources and build
COPY apps ./apps
COPY packages ./packages
RUN bun run build --filter=@onetok/api

# ---------- Runtime stage ----------
FROM oven/bun:1.3.14 AS runtime

WORKDIR /app
ENV NODE_ENV=production

# The bundle inlines @onetok/db and @onetok/shared; only the native argon2
# addon is external and must resolve from node_modules at runtime.
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/package.json ./package.json
RUN bun add argon2@0.44.0

EXPOSE 3000

CMD ["node", "dist/bundle/index.js"]
