import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { messaging } from 'firebase-admin';
import { VertexAI } from '@google-cloud/vertexai';
import { BigQuery } from '@google-cloud/bigquery';

import { DbService } from './services/dbService.js';
import { AiService } from './services/aiService.js';
import { FcmService } from './services/fcmService.js';
import { BigQueryService } from './services/bigQueryService.js';
import { NudgeController } from './controllers/nudgeController.js';

if (process.env.NODE_ENV !== 'test') {
  initializeApp();
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(helmet());
app.use(rateLimit({ windowMs: 60_000, max: 60, keyGenerator: (req) => req.body?.userId || req.ip }));

export const setupDependencies = () => {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT || 'moodbite-project';
  const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
  
  const firestore = getFirestore();
  const fcmClient = messaging();
  const vertexAi = new VertexAI({ project: projectId, location });
  const bigquery = new BigQuery({ projectId });

  const aiService = new AiService(vertexAi);
  const dbService = new DbService(firestore);
  const fcmService = new FcmService(fcmClient);
  const bigQueryService = new BigQueryService(bigquery, 'analytics', 'meal_mood_triplets');

  const nudgeController = new NudgeController(dbService, aiService, fcmService, bigQueryService);
  return { nudgeController };
};

if (process.env.NODE_ENV !== 'test') {
  const { nudgeController } = setupDependencies();
  
  app.post('/send-nudge', nudgeController.sendNudge);
  app.post('/checkin-callback', nudgeController.checkinCallback);

  const port = process.env.PORT || 8082;
  app.listen(port, () => {
    console.log(`Nudge service listening on port ${port}`);
  });
}

export { app };
