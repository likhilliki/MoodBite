import { messaging } from 'firebase-admin';
import { Result, wrapAsync } from '@moodbite/shared';

export class FcmService {
  constructor(private fcm: messaging.Messaging) {}

  async sendNudge(userId: string, targetToken: string, messageBody: string, mealId: string): Promise<Result<string>> {
    return wrapAsync(
      (async () => {
        // FCM sends are idempotent when using deduplication logic (like apns headers or fcm-options)
        // Here we build the message with options
        const deduplicationKey = `${mealId}-${Date.now()}`;
        
        const message: messaging.Message = {
          token: targetToken,
          notification: {
            title: 'MoodBite Check-in',
            body: messageBody,
          },
          data: {
            deduplicationKey,
            mealId,
          },
        };

        const response = await this.fcm.send(message);
        return response;
      })()
    );
  }
}
