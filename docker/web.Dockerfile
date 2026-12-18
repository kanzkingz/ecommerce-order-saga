# One Dockerfile for both Next.js apps:  --build-arg APP=web | dashboard-web
FROM node:22-alpine AS build
ARG APP=web
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @shop/shared build && pnpm --filter ${APP} build

FROM node:22-alpine
ARG APP=web
ENV APP=${APP}
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build /repo/apps/${APP}/.next/standalone ./
COPY --from=build /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build /repo/apps/${APP}/public ./apps/${APP}/public
USER node
EXPOSE 3000
CMD ["sh", "-c", "node apps/$APP/server.js"]
