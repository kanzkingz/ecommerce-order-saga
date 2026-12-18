# One Dockerfile for every NestJS app:  docker build --build-arg APP=auth-service -f docker/nest.Dockerfile .
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
ARG APP
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @shop/shared build && pnpm --filter ${APP} build
# self-contained prod node_modules (incl. @shop/shared) for just this app
RUN pnpm --filter ${APP} deploy --prod /out && cp -r apps/${APP}/dist /out/dist

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
USER node
CMD ["node", "dist/main"]
