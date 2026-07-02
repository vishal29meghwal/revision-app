/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RevisionHistory {
  date: string; // YYYY-MM-DD
  rating: 'Complete' | 'Hard' | 'Easy' | 'Skip';
  stageBefore: number;
  stageAfter: number;
  intervalCalculated: number;
}

export interface Topic {
  id: string;
  title: string;
  subject?: string;
  tags?: string[];
  createdAt: string; // YYYY-MM-DD (Date first studied)
  lastRevisedAt: string | null; // YYYY-MM-DD
  nextRevisionAt: string; // YYYY-MM-DD
  stage: number; // 0 for new, increases on Complete/Hard/Easy
  history: RevisionHistory[];
}

export interface UserSettings {
  examName: string;
  examDate: string; // YYYY-MM-DD
  maxDailyRevisions: number; // default 50
  theme: 'light' | 'dark';
}

export interface AppState {
  examName: string;
  examDate: string;
  maxDailyRevisions: number;
  theme: 'light' | 'dark';
  topics: Topic[];
  isFirstLaunch: boolean;
}
