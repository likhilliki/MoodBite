import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { BigQuery } from '@google-cloud/bigquery';
import { AiPredictionService } from './services/aiPredictionService.js';
import { DbService } from './services/dbService.js';
import { BigQueryService } from './services/bigQueryService.js';
import { PatternController } from './controllers/patternController.js';

if (process.env.NODE_ENV !== 'test') {
  initializeApp();
}

const app = express();
app.use(express.json());
app.use(helmet());
app.use(rateLimit({ windowMs: 60_000, max: 60, keyGenerator: (req) => req.body?.userId || req.ip }));

export const setupDependencies = () => {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT || 'moodbite-project';
  const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
  const endpointId = process.env.VERTEX_AUTOML_ENDPOINT_ID || 'MOCK';

  const firestore = getFirestore();
  const bigquery = new BigQuery({ projectId });

  const aiPredictionService = new AiPredictionService(projectId, location, endpointId);
  const dbService = new DbService(firestore);
  const bigQueryService = new BigQueryService(bigquery);

  const patternController = new PatternController(bigQueryService, aiPredictionService, dbService);
  return { patternController };
};

if (process.env.NODE_ENV !== 'test') {
  const { patternController } = setupDependencies();
  
  // Pub/Sub pushes directly to root or a specific route
  app.post('/', patternController.handlePubsubPush);

  const port = process.env.PORT || 8081;
  app.listen(port, () => {
    console.log(`Pattern service listening on port ${port}`);
  });
}

export { app };
