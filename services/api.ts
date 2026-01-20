import { BACKEND_URL } from '../constants';
import { Deck, UserProgress } from '../types';

export type ApiResponse<T> = T & {
  success?: boolean;
  error?: string;
  message?: string;
};

const fetchJson = async <T>(params: Record<string, string>, method: 'GET' | 'POST' = 'GET', body?: any): Promise<ApiResponse<T>> => {
  try {
    const url = new URL(BACKEND_URL);
    Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));

    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', // Google Apps Script often prefers text/plain to avoid preflight OPTIONS issues
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url.toString(), options);
    if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
    }
    const json = await response.json();
    return json as ApiResponse<T>;
  } catch (e) {
    console.error("API Error", e);
    return { error: e instanceof Error ? e.message : "Unknown error" } as ApiResponse<T>;
  }
};

export const api = {
  /**
   * Initializes the Google Sheet with required headers/tabs
   */
  async initBackend() {
    return fetchJson<{message: string}>({ path: 'init' });
  },

  /**
   * Triggers the server-side auto-seeding process
   */
  async seedDatabase() {
    return fetchJson<{
      message: string, 
      characters_added: number,
      deck_size: number
    }>({ path: 'seed' });
  },

  /**
   * Fetches decks from the 'decks' sheet
   */
  async getDecks() {
    return fetchJson<Deck[]>({ path: 'decks' });
  },

  /**
   * Fetches characters from 'hanzi' sheet (for future sync)
   */
  async getCharacters() {
    return fetchJson<any[]>({ path: 'characters' });
  },

  /**
   * Pushes user progress to the sheet
   */
  async syncProgress(progress: UserProgress[]) {
    return fetchJson<{success: boolean}>({ path: 'sync_progress' }, 'POST', progress);
  }
};