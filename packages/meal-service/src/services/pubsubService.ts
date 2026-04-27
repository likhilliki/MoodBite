import { PubSub } from '@google-cloud/pubsub';
import { Result, wrapAsync } from '@moodbite/shared';

export class PubsubService {
  constructor(private pubsub: PubSub) {}

  async publishMealLogged(mealId: string, userId: string): Promise<Result<string>> {
    return wrapAsync(
      (async () => {
        const topic = this.pubsub.topic('meal-logged');
        const dataBuffer = Buffer.from(JSON.stringify({ mealId, userId }));
        return await topic.publishMessage({ data: dataBuffer });
      })()
    );
  }
}
