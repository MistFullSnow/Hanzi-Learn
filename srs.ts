import { UserProgress, SRSGrade } from '../types';

export const calculateNextReview = (
  hanzi: string,
  grade: SRSGrade,
  currentProgress?: UserProgress
): UserProgress => {
  const now = Date.now();
  const dayMillis = 24 * 60 * 60 * 1000;

  // Defaults for new cards
  let interval = 0;
  let repetitions = 0;
  let ease = 2.5;

  if (currentProgress) {
    interval = currentProgress.interval;
    repetitions = currentProgress.repetitions;
    ease = currentProgress.ease;
  }

  if (grade >= SRSGrade.GOOD) {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * ease);
    }
    repetitions += 1;
  } else {
    repetitions = 0;
    interval = 1;
  }

  // Update E-Factor (SM-2 standard formula)
  ease = ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
  if (ease < 1.3) ease = 1.3;

  return {
    hanzi,
    ease,
    interval,
    repetitions,
    lastReview: now,
    dueDate: now + (interval * dayMillis),
    state: grade < SRSGrade.GOOD ? 'relearning' : 'review',
    lapses: currentProgress ? (currentProgress.lapses || 0) + (grade < SRSGrade.GOOD ? 1 : 0) : 0
  };
};