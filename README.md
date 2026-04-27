# MoodBite 🍔 -> 😌

MoodBite is a smart food & health tracking app powered by Google Cloud platforms and Gemini 1.5. It focuses on the correlation between what users eat and how they feel.

## Architecture

This is a `pnpm` monorepo containing multiple microservices, a shared library, and a Vite-based single-page application.

### `apps/web`
- **Stack**: Vite, React, TypeScript, Tailwind CSS, Zustand, React Query.
- **Goal**: Full PWA capable of tracking meals with an offline-first queue syncing to the `meal-service`.
- **Run**: `cd apps/web && pnpm dev`

### `apps/e2e`
- **Stack**: Playwright.
- **Goal**: Full user journey tests ensuring core navigation and offline synchronization expectations.
- **Run**: `cd apps/e2e && pnpm test`

### `packages/shared`
- **Shared utilities & dependencies**

### `packages/meal-service`, `packages/pattern-service`, `packages/nudge-service`
- **Stack**: Express, Firebase Admin, Gemini 1.5 Flash/Pro, BigQuery, Pub/Sub, Vertex AI, Tasks.

## Setup & Deployment

### 1. Local Setup
1. **Pnpm Install:** Install workspace dependencies:
   ```bash
   pnpm install
   ```
2. **Firebase Emulators:** For local development without incurring Cloud costs:
   ```bash
   npm install -g firebase-tools
   firebase init emulators
   firebase emulators:start --only firestore,storage,pubsub
   ```
3. **Database Rules:** Configured in `firestore.rules` and `storage.rules`, providing secure RLS mappings matching JWT UIDs. Database composite indexes are declared in `firestore.indexes.json`.

### 2. Testing
- **Unit Tests:** Run `pnpm test` from the root (uses Vitest).
- **E2E Tests:** Run `pnpm test` from `apps/e2e` after ensuring your development server is active!

### 3. CI/CD & Cloud Build
A pre-formatted `cloudbuild.yaml` establishes deployment steps for containerizing all 3 microservices and pushing them onto the Artifact Registry.
```bash
gcloud builds submit --config cloudbuild.yaml .
```

### 4. Continuous Delivery to Cloud Run
Using Google Cloud Deploy, the `clouddeploy.yaml` abstracts pipeline stages explicitly for multi-environment gating (Staging -> Production).

### 5. Google Cloud Infrastructure (Terraform)
Under `terraform/`, use HashiCorp Terraform to enforce desired state provisioning (Cloud Armor, Pub/Sub topics, Cloud Tasks).
```bash
cd terraform
terraform init
terraform apply
```
