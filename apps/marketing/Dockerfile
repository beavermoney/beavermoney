FROM node:24-bookworm-slim AS build
RUN npm install -g pnpm@10.33.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY apps/marketing/package.json apps/marketing/package.json
COPY patches patches
RUN pnpm install --frozen-lockfile
COPY assets assets
COPY apps/marketing apps/marketing
ARG VITE_SERVER_URL=/api
ARG VITE_APP_URL=https://app.corgimoney.com
ARG VITE_SENTRY_DSN
ARG VITE_LOGO_DEV_PUBLISHABLE_KEY
RUN pnpm --filter corgimoney-marketing build

FROM caddy:2-alpine
COPY apps/marketing/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/marketing/dist /srv
ENV PORT=8080
EXPOSE 8080
