import { UserProgress, HanziData, Deck, SRSGrade } from '../types';
import { DEMO_HANZI_DATA } from '../constants';

const DB_NAME = 'HanziTrainerDB';
const DB_VERSION = 1;

export class DBService {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = (event) => reject(event);

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        this.seedInitialData();
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Store for Characters
        if (!db.objectStoreNames.contains('hanzi')) {
          db.createObjectStore('hanzi', { keyPath: 'char' });
        }

        // Store for User Progress
        if (!db.objectStoreNames.contains('progress')) {
          const progressStore = db.createObjectStore('progress', { keyPath: 'hanzi' });
          progressStore.createIndex('dueDate', 'dueDate', { unique: false });
        }

        // Store for Decks
        if (!db.objectStoreNames.contains('decks')) {
          db.createObjectStore('decks', { keyPath: 'id' });
        }

        // Store for Settings
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };
    });
  }

  async seedInitialData() {
    // Seed demo data if empty
    const count = await this.count('hanzi');
    if (count === 0) {
      await this.saveHanziBatch(Object.values(DEMO_HANZI_DATA));
      await this.saveDeck({
        id: 'hsk1',
        name: 'HSK 1 (Demo)',
        description: 'Basic characters',
        isSystem: true,
        cards: Object.keys(DEMO_HANZI_DATA)
      });
    }
  }

  private async count(storeName: string): Promise<number> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not initialized');
      const transaction = this.db.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const req = store.count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async getHanzi(char: string): Promise<HanziData | undefined> {
    return this.get('hanzi', char);
  }

  async saveHanziBatch(data: HanziData[]): Promise<void> {
    if (!this.db) throw new Error('DB not init');
    const tx = this.db.transaction(['hanzi'], 'readwrite');
    const store = tx.objectStore('hanzi');
    data.forEach(item => store.put(item));
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
    });
  }

  async getProgress(hanzi: string): Promise<UserProgress | undefined> {
    return this.get('progress', hanzi);
  }

  async getAllProgress(): Promise<UserProgress[]> {
    return this.getAll('progress');
  }

  async saveProgress(progress: UserProgress): Promise<void> {
    return this.put('progress', progress);
  }

  async getDueReviews(): Promise<UserProgress[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not init');
      const tx = this.db.transaction(['progress'], 'readonly');
      const store = tx.objectStore('progress');
      const index = store.index('dueDate');
      const now = Date.now();
      const range = IDBKeyRange.upperBound(now);
      const request = index.getAll(range);
      
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Returns progress items that match the given deck and are considered "Learned"
   * (Green/Blue status, or interval > 1 day)
   */
  async getLearnedItemsForDeck(deckCards: string[]): Promise<UserProgress[]> {
    const allProgress = await this.getAllProgress();
    const cardSet = new Set(deckCards);
    
    return allProgress.filter(p => {
      // Must be in the deck
      if (!cardSet.has(p.hanzi)) return false;
      
      // Must be considered "Learned" (Good/Easy previously selected)
      // Criteria: interval > 1 means they passed it at least once with Good/Easy
      // OR state is 'review' and interval > 0
      return p.interval > 1 || (p.state === 'review' && p.interval > 0);
    });
  }

  async saveDeck(deck: Deck): Promise<void> {
    return this.put('decks', deck);
  }

  async getDecks(): Promise<Deck[]> {
    return this.getAll('decks');
  }

  // Generic helpers
  private async get(storeName: string, key: string): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not init');
      const tx = this.db.transaction([storeName], 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async put(storeName: string, value: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not init');
      const tx = this.db.transaction([storeName], 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  private async getAll(storeName: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject('DB not init');
      const tx = this.db.transaction([storeName], 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
}

export const db = new DBService();