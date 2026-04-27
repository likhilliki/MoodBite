import { CloudTasksClient } from '@google-cloud/tasks';
import { Result, wrapAsync } from '@moodbite/shared';

export class TaskService {
  constructor(private client: CloudTasksClient, private projectId: string, private location: string, private queue: string) {}

  async enqueueCheckinNudge(mealId: string, userId: string): Promise<Result<string>> {
    return wrapAsync(
      (async () => {
        const parent = this.client.queuePath(this.projectId, this.location, this.queue);
        
        const scheduleTime = Math.floor(Date.now() / 1000) + 2 * 60 * 60; // 2 hours later
        const payload = { mealId, userId };
        const url = process.env.NUDGE_SERVICE_URL || `https://nudge-service.a.run.app/send-nudge`;
        
        const task = {
          httpRequest: {
            httpMethod: 'POST' as const,
            url,
            headers: {
              'Content-Type': 'application/json',
            },
            body: Buffer.from(JSON.stringify(payload)).toString('base64'),
          },
          scheduleTime: {
            seconds: scheduleTime,
          },
        };

        const [response] = await this.client.createTask({ parent, task });
        return response.name || '';
      })()
    );
  }
}
