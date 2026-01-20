export enum SRSGrade {
  AGAIN = 0,
  HARD = 1,
  GOOD = 2,
  EASY = 3
}

export interface HanziData {
  char: string;
  pinyin: string;
  meaning: string;
  radical: string;
  strokeCount: number;
  level: number; // HSK Level
  strokes: string[]; // SVG Path Data
  medians?: number[][][]; // Optional for advanced checking
}

export interface UserProgress {
  hanzi: string;
  ease: number; // E-Factor (starts at 2.5)
  interval: number; // Days
  repetitions: number;
  dueDate: number; // Timestamp
  state: 'new' | 'learning' | 'review' | 'relearning';
  lastReview: number;
  lapses: number;
}

export interface Deck {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  cards: string[]; // List of Hanzi characters
}

export interface StatEntry {
  date: string; // ISO date string YYYY-MM-DD
  reviews: number;
  correct: number;
  timeSpent: number; // Seconds
}

export interface AppSettings {
  apiUrl: string;
  userName: string;
  dailyGoal: number;
}