import { Firestore } from 'firebase-admin/firestore';
import { Archetype, Result, wrapAsync } from '@moodbite/shared';

export class DbService {
  constructor(private firestore: Firestore) {}

  async flagDangerWindow(userId: string, probability: number, archetype: Archetype): Promise<Result<void>> {
    return wrapAsync(
      (async () => {
        await this.firestore.collection('dangerWindows').add({
          userId,
          probability,
          archetype,
          active: true,
          timestamp: new Date().toISOString()
        });
      })()
    );
  }
  
  async updateUserArchetype(userId: string, archetype: Archetype): Promise<Result<void>> {
    return wrapAsync(
      (async () => {
         await this.firestore.collection('users').doc(userId).set({ archetype }, { merge: true });
      })()
    );
  }
}
