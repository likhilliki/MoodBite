FROM node:20-alpine
WORKDIR /app

RUN npm install -g pnpm

COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/pattern-service ./packages/pattern-service

RUN pnpm install --filter @moodbite/pattern-service...
RUN pnpm --filter @moodbite/pattern-service build

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 8081
ENV PORT=8081
WORKDIR /app/packages/pattern-service
CMD ["npm", "start"]
