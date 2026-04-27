FROM node:20-alpine
WORKDIR /app

RUN npm install -g pnpm

COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/nudge-service ./packages/nudge-service

RUN pnpm install --filter @moodbite/nudge-service...
RUN pnpm --filter @moodbite/nudge-service build

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 8082
ENV PORT=8082
WORKDIR /app/packages/nudge-service
CMD ["npm", "start"]
