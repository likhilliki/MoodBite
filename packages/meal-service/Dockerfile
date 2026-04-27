FROM node:20-alpine
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy workspace requirements
COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/meal-service ./packages/meal-service

# Install and build
RUN pnpm install --filter @moodbite/meal-service...
RUN pnpm --filter @moodbite/meal-service build

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Run the app
EXPOSE 8080
ENV PORT=8080
WORKDIR /app/packages/meal-service
CMD ["npm", "start"]
