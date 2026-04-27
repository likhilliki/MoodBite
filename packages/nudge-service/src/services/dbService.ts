import { Firestore } from 'firebase-admin/firestore';
import { Result, wrapAsync, Archetype } from '@moodbite/shared';

export class DbService {
  constructor(private firestore: Firestore) {}

  async getActiveDangerWindow(userId: string): Promise<Result<{ archetype: Archetype; docId: string } | null>> {
    return wrapAsync(
      (async () => {
        const snap = await this.firestore.collection('dangerWindows')
          .where('userId', '==', userId)
          .where('active', '==', true)
          .orderBy('timestamp', 'desc')
          .limit(1)
          .get();

        if (snap.empty) return null;
        const data = snap.docs[0].data();
        return { archetype: data.archetype as Archetype, docId: snap.docs[0].id };
      })()
    );
  }

  async clearDangerWindow(docId: string): Promise<Result<void>> {
    return wrapAsync(
      (async () => {
        await this.firestore.collection('dangerWindows').doc(docId).update({ active: false });
      })()
    );
  }

  async completeTriplet(mealId: string, energy: number, focus: number, digestion: number): Promise<Result<void>> {
    return wrapAsync(
      (async () => {
        await this.firestore.collection('meals').doc(mealId).update({
          energy, focus, digestion, postMealCompletedAt: new Date().toISOString()
        });
      })()
    );
  }

  async getUserToken(userId: string): Promise<Result<string | null>> {
    return wrapAsync(
      (async () => {
        const userDoc = await this.firestore.collection('users').doc(userId).get();
        if (!userDoc.exists) return null;
        return userDoc.data()?.fcmToken || null;
      })()
    );
  }
}
