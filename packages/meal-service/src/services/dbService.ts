import { Firestore } from 'firebase-admin/firestore';
import { MealDocument, Result, wrapAsync } from '@moodbite/shared';
import crypto from 'crypto';

export class DbService {
  constructor(private firestore: Firestore) {}

  hashPhoto(photoBase64: string): string {
    return crypto.createHash('sha256').update(photoBase64).digest('hex');
  }

  async checkPhotoCache(photoBase64: string): Promise<Result<MealDocument | null>> {
    return wrapAsync(
      (async () => {
        const hash = this.hashPhoto(photoBase64);
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        
        const cachedSnap = await this.firestore.collection('photoCache')
          .where('hash', '==', hash)
          .where('timestamp', '>=', sevenDaysAgo)
          .limit(1)
          .get();

        if (cachedSnap.empty) {
          return null;
        }

        return cachedSnap.docs[0].data().analysis as MealDocument;
      })()
    );
  }

  async savePhotoCache(photoBase64: string, analysis: Partial<MealDocument>): Promise<Result<void>> {
    return wrapAsync(
       this.firestore.collection('photoCache').add({
         hash: this.hashPhoto(photoBase64),
         analysis,
         timestamp: new Date().toISOString()
       }).then(() => undefined)
    );
  }

  async saveMeal(meal: MealDocument): Promise<Result<void>> {
    return wrapAsync(
      this.firestore.collection('meals').doc(meal.mealId).set(meal).then(() => undefined)
    );
  }
}
