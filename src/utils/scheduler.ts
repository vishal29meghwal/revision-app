/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Topic, RevisionHistory } from '../types';

// Pure local calendar date helpers to avoid timezone shifts
export function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateStr: string, days: number): string {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

export function daysBetween(dateStr1: string, dateStr2: string): number {
  const date1 = parseDate(dateStr1);
  const date2 = parseDate(dateStr2);
  const diffTime = date2.getTime() - date1.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Calculates base interval based on the revision stage.
 * Standard spaced intervals: 1 day, 3 days, 7 days, 14 days, 28 days, etc.
 */
export function getBaseInterval(stage: number): number {
  if (stage <= 0) return 1;
  if (stage === 1) return 3;
  if (stage === 2) return 7;
  if (stage === 3) return 14;
  if (stage === 4) return 28;
  return Math.min(180, 28 * Math.pow(2, stage - 4));
}

/**
 * Intelligent Deadline-Based Spaced Repetition Engine
 * Calculates the next revision interval dynamically using:
 * - Current stage of the topic
 * - User rating (Complete, Hard, Easy, Skip)
 * - Days remaining to the exam
 * - Total time window (since the topic was first studied to the exam date)
 */
export function calculateNextInterval(
  stageBefore: number,
  rating: 'Complete' | 'Hard' | 'Easy' | 'Skip',
  createdAt: string,
  today: string,
  examDate: string
): { interval: number; stageAfter: number } {
  if (rating === 'Skip') {
    // Skip does not advance stage, just pushes to tomorrow
    return { interval: 1, stageAfter: stageBefore };
  }

  const stageAfter = stageBefore + 1;
  const baseInt = getBaseInterval(stageBefore);

  // 1. Rating multiplier
  let ratingMultiplier = 1.0;
  if (rating === 'Easy') {
    ratingMultiplier = 2.0;
  } else if (rating === 'Hard') {
    ratingMultiplier = 0.4;
  }

  const targetInterval = Math.max(1, Math.round(baseInt * ratingMultiplier));

  // 2. Proximity scaling (Rule: give more reviews to topics studied earlier, compress for late ones)
  const totalDuration = daysBetween(createdAt, examDate);
  const daysToExam = daysBetween(today, examDate);

  if (daysToExam <= 0) {
    // If exam is today or in the past, default to 1 day interval
    return { interval: 1, stageAfter };
  }

  // Calculate age scale: topics studied close to exam get compressed base intervals
  const topicAgeScale = Math.min(1.0, Math.max(0.2, totalDuration / 60));
  let interval = Math.max(1, Math.round(targetInterval * topicAgeScale));

  // 3. Compression scale (Rule: automatically compress as exam is near)
  // Ensure we don't schedule beyond the exam, and leave room for a future review
  const maxAllowedInterval = Math.max(1, Math.round(daysToExam * 0.6));
  interval = Math.min(interval, maxAllowedInterval);

  // 4. Final Review Timing (Rule: schedule the final review 1-3 days before exam)
  // If the next calculated review lands on or after (exam - 1) day, pull it to the "golden window"
  if (interval >= daysToExam - 1) {
    if (daysToExam >= 3) {
      interval = daysToExam - 2; // Lands exactly 2 days before the exam
    } else if (daysToExam === 2) {
      interval = 1; // Lands exactly 1 day before the exam
    } else {
      interval = 1; // Lands on exam eve
    }
  }

  return { interval: Math.max(1, interval), stageAfter };
}

/**
 * Workload Balancer
 * Checks nearby days [-1, 0, +1, +2] to find a day with the lowest scheduled workload.
 * Respects boundaries: must be in the future (>= today + 1) and before the exam (<= exam - 1).
 */
export function balanceWorkload(
  targetDate: string,
  topics: Topic[],
  examDate: string,
  today: string
): string {
  const datesToCheck: string[] = [];
  
  // Look around the target date by -1, 0, +1, +2 days
  for (const offset of [-1, 0, 1, 2]) {
    const candidate = addDays(targetDate, offset);
    const offsetFromToday = daysBetween(today, candidate);
    const offsetFromExam = daysBetween(candidate, examDate);
    
    // Must be at least tomorrow and at least 1 day before the exam
    if (offsetFromToday >= 1 && offsetFromExam >= 1) {
      datesToCheck.push(candidate);
    }
  }
  
  if (datesToCheck.length === 0) {
    return targetDate; // Fallback to original
  }

  // Calculate existing workloads for these dates
  const workloadMap: Record<string, number> = {};
  for (const d of datesToCheck) {
    workloadMap[d] = 0;
  }

  for (const t of topics) {
    if (workloadMap[t.nextRevisionAt] !== undefined) {
      workloadMap[t.nextRevisionAt]++;
    }
  }

  // Find date with absolute minimum workload
  let bestDate = targetDate;
  let minWorkload = Infinity;

  for (const d of datesToCheck) {
    const wl = workloadMap[d];
    if (wl < minWorkload) {
      minWorkload = wl;
      bestDate = d;
    } else if (wl === minWorkload && d === targetDate) {
      // Tie-breaker: prefer the original target date
      bestDate = d;
    }
  }

  return bestDate;
}

/**
 * Regenerates future revision dates automatically when the exam date changes.
 * Preserves completed revision history and current stages.
 */
export function regenerateSchedules(
  topics: Topic[],
  newExamDate: string,
  today: string
): Topic[] {
  // Let's copy topics and rebuild each future schedule
  const updatedTopics = topics.map((t) => {
    const topic = { ...t, history: [...t.history] };
    
    // Find last successful review (excluding skips that didn't change stage)
    const completedHistory = topic.history.filter((h) => h.rating !== 'Skip');
    const lastCompleted = completedHistory[completedHistory.length - 1];

    if (lastCompleted) {
      // Regenerate based on the last completed review's parameters
      const lastRating = lastCompleted.rating;
      const stageBefore = lastCompleted.stageBefore;
      const baseDate = lastCompleted.date;

      const { interval } = calculateNextInterval(
        stageBefore,
        lastRating,
        topic.createdAt,
        baseDate,
        newExamDate
      );

      // The next revision should be from baseDate + interval, or at least tomorrow if that's in the past
      let nextDate = addDays(baseDate, interval);
      if (daysBetween(today, nextDate) < 1) {
        nextDate = addDays(today, 1);
      }
      
      topic.nextRevisionAt = nextDate;
    } else {
      // Topic was never successfully completed, schedule from creation date
      const { interval } = calculateNextInterval(
        0,
        'Complete',
        topic.createdAt,
        topic.createdAt,
        newExamDate
      );

      let nextDate = addDays(topic.createdAt, interval);
      if (daysBetween(today, nextDate) < 1) {
        nextDate = addDays(today, 1);
      }
      topic.nextRevisionAt = nextDate;
    }
    
    return topic;
  });

  // Now, run a workload balance pass sequentially on all future topics to smooth things out
  const balancedTopics: Topic[] = [];
  for (const topic of updatedTopics) {
    // Only balance if scheduled in the future
    if (daysBetween(today, topic.nextRevisionAt) >= 1) {
      const balancedDate = balanceWorkload(topic.nextRevisionAt, balancedTopics, newExamDate, today);
      topic.nextRevisionAt = balancedDate;
    }
    balancedTopics.push(topic);
  }

  return balancedTopics;
}

/**
 * Priority score for sorting today's revisions when exceeding the daily limit.
 * Higher score = higher priority.
 */
export function getPriorityScore(topic: Topic, today: string, examDate: string): number {
  let score = 0;

  // 1. Days Overdue (highest priority)
  const daysOverdue = daysBetween(topic.nextRevisionAt, today);
  if (daysOverdue > 0) {
    score += daysOverdue * 100;
  }

  // 2. Proximity to Exam
  const daysToExam = daysBetween(today, examDate);
  if (daysToExam > 0 && daysToExam < 7) {
    score += (7 - daysToExam) * 50;
  }

  // 3. Stage urgency (lower stage = closer to forgetting, more fragile memory)
  score += (10 - Math.min(topic.stage, 10)) * 20;

  // 4. Has past Hard rating
  const hasHardRating = topic.history.some((h) => h.rating === 'Hard');
  if (hasHardRating) {
    score += 50;
  }

  return score;
}
