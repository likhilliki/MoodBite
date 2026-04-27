import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { PubSub } from '@google-cloud/pubsub';
import { CloudTasksClient } from '@google-cloud/tasks';
import { VertexAI } from '@google-cloud/vertexai';
import { AiService } from './services/aiService.js';
import { DbService } from './services/dbService.js';
import { PubsubService } from './services/pubsubService.js';
import { TaskService } from './services/taskService.js';
import { MealController } from './controllers/mealController.js';
import { authMiddleware } from './middleware/authMiddleware.js';

if (process.env.NODE_ENV !== 'test') {
  initializeApp({
    // credential: cert(serviceAccount) -- Assumes default service account in Cloud Run
  });
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(helmet());
app.use(rateLimit({ windowMs: 60_000, max: 60, keyGenerator: (req) => req.body?.userId || req.ip }));

export const setupDependencies = () => {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT || 'moodbite-project';
  const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
  
  const firestore = getFirestore();
  const pubsub = new PubSub({ projectId });
  const tasksClient = new CloudTasksClient();
  const vertexAi = new VertexAI({ project: projectId, location });

  const aiService = new AiService(vertexAi, projectId);
  const dbService = new DbService(firestore);
  const pubsubService = new PubsubService(pubsub);
  const taskService = new TaskService(tasksClient, projectId, location, 'checkin-nudges');

  const mealController = new MealController(aiService, dbService, pubsubService, taskService);
  return { mealController };
};

if (process.env.NODE_ENV !== 'test') {
  const { mealController } = setupDependencies();
  app.post('/log-meal', authMiddleware, mealController.logMeal);

  const port = process.env.PORT || 8080;
  app.listen(port, () => {
    console.log(`Meal service listening on port ${port}`);
  });
}

export { app };
