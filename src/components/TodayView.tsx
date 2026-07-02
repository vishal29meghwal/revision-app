/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  BookOpen, 
  Calendar as CalendarIcon, 
  Flame, 
  SlidersHorizontal,
  Info,
  CheckCircle2,
  HelpCircle,
  Hash,
  Sparkles,
  CalendarCheck
} from 'lucide-react';
import { Topic, UserSettings } from '../types';
import { daysBetween, getPriorityScore, addDays } from '../utils/scheduler';

interface TodayViewProps {
  topics: Topic[];
  settings: UserSettings;
  today: string;
  onReview: (topicId: string, rating: 'Complete' | 'Hard' | 'Easy' | 'Skip') => void;
  onAddTopic: (topic: { title: string; subject?: string; tags?: string[] }) => void;
}

export default function TodayView({ topics, settings, today, onReview, onAddTopic }: TodayViewProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newTags, setNewTags] = useState('');
  const [error, setError] = useState('');

  // 1. Filter and prioritize due topics
  const allDueTopics = topics.filter((t) => daysBetween(t.nextRevisionAt, today) >= 0);
  
  // Sort by priority score (overdue first, low stage first, etc.)
  const prioritizedTopics = [...allDueTopics].sort((a, b) => {
    return getPriorityScore(b, today, settings.examDate) - getPriorityScore(a, today, settings.examDate);
  });

  // Limit today's active list
  const activeTopics = prioritizedTopics.slice(0, settings.maxDailyRevisions);
  const excessCount = Math.max(0, prioritizedTopics.length - settings.maxDailyRevisions);

  // Statistics for today's summary
  const completedTodayCount = topics.filter((t) => {
    if (!t.lastRevisedAt) return false;
    if (t.lastRevisedAt !== today) return false;
    const todayReviews = t.history.filter((h) => h.date === today && h.rating !== 'Skip');
    return todayReviews.length > 0;
  }).length;

  // Streak calculation (simple active streak)
  const currentStreak = React.useMemo(() => {
    // Check consecutive days of completed reviews
    let streak = 0;
    let checkDateStr = today;
    
    // We search backwards from today
    while (true) {
      const revisedOnDay = topics.some((t) => 
        t.history.some((h) => h.date === checkDateStr && h.rating !== 'Skip')
      );
      if (revisedOnDay) {
        streak++;
        checkDateStr = addDays(checkDateStr, -1);
      } else {
        // If they did nothing today but did yesterday, the streak is still active
        if (checkDateStr === today) {
          checkDateStr = addDays(checkDateStr, -1);
          continue;
        }
        break;
      }
    }
    return streak;
  }, [topics, today]);

  const daysToExam = daysBetween(today, settings.examDate);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setError('Topic title is required.');
      return;
    }

    const tagsArray = newTags
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    onAddTopic({
      title: newTitle.trim(),
      subject: newSubject.trim() || undefined,
      tags: tagsArray.length > 0 ? tagsArray : undefined,
    });

    setNewTitle('');
    setNewSubject('');
    setNewTags('');
    setError('');
    setShowAddModal(false);
  };

  return (
    <div className="pb-24">
      {/* Exam Status Header Card */}
      <div id="today-header-card" className="bg-[#fdfcff] dark:bg-zinc-950 border-b border-[#e1e2e5] dark:border-zinc-800 pt-6 pb-6 px-6 transition-colors duration-300">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#0056d2] dark:text-[#dbe1ff] font-sans tracking-widest uppercase block mb-1">
              REVISION CONSOLE
            </span>
            <h1 className="text-xl font-bold text-[#1a1c1e] dark:text-zinc-50 tracking-tight leading-tight">
              {settings.examName || 'No Exam Configured'}
            </h1>
            <p className="text-xs text-[#74777f] dark:text-zinc-400 mt-1 font-sans flex items-center gap-1.5 font-medium">
              <CalendarIcon className="w-3.5 h-3.5" />
              {daysToExam > 0 ? (
                <span>
                  Exam date • <span className="text-[#ba1a1a] dark:text-rose-400 font-bold">{daysToExam} Days Remaining</span>
                </span>
              ) : 'Exam Day!'}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {currentStreak > 0 && (
              <div className="bg-[#dbe1ff] dark:bg-zinc-850 px-3 py-1.5 rounded-xl border border-[#0056d2]/10 dark:border-zinc-700/40 flex flex-col items-center">
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#0056d2] dark:text-[#dbe1ff] leading-none">
                  Streak
                </span>
                <div className="flex items-center gap-0.5 text-[#0056d2] dark:text-zinc-100 font-mono font-black text-sm mt-1 leading-none">
                  <Flame className="w-3.5 h-3.5 fill-current" />
                  <span>{currentStreak}</span>
                </div>
              </div>
            )}

            <button
              id="add-topic-header-btn"
              onClick={() => setShowAddModal(true)}
              className="h-10 w-10 rounded-full bg-[#0056d2] hover:bg-opacity-90 dark:bg-zinc-100 dark:hover:bg-opacity-90 text-white dark:text-zinc-950 flex items-center justify-center shadow-md transition-all active:scale-95 cursor-pointer"
              title="Add Topic"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Today List */}
      <div className="max-w-md mx-auto px-4 mt-6">
        {/* Workload Summary Bar */}
        <div className="flex justify-between items-center mb-5 bg-[#f0f3fa] dark:bg-zinc-900/40 p-3 rounded-2xl border border-[#dce2f0] dark:border-zinc-800/50">
          <div className="text-xs text-[#44474e] dark:text-zinc-400 font-semibold">
            Due Today:{' '}
            <span className="text-[#0056d2] dark:text-[#dbe1ff] font-bold font-mono">
              {allDueTopics.length}
            </span>
          </div>
          <div className="text-xs text-[#44474e] dark:text-zinc-400 font-semibold">
            Limit:{' '}
            <span className="text-zinc-950 dark:text-zinc-100 font-bold font-mono">
              {settings.maxDailyRevisions}
            </span>
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
            Done:{' '}
            <span className="font-bold font-mono">
              {completedTodayCount}
            </span>
          </div>
        </div>

        {/* Burnout/Limit Warning Banner */}
        {excessCount > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 p-3.5 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/30 rounded-2xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3"
          >
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Workload optimized for burnout prevention</span>
              <p className="mt-0.5 text-amber-700/85 dark:text-amber-400/80 leading-relaxed">
                {excessCount} lower priority reviews have been balanced to upcoming days. Focus on these {activeTopics.length} critical topics today.
              </p>
            </div>
          </motion.div>
        )}

        <AnimatePresence mode="popLayout">
          {activeTopics.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center py-16 bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-800/80 rounded-3xl p-8"
            >
              <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                You're All Caught Up!
              </h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 max-w-xs mx-auto">
                {completedTodayCount > 0 
                  ? `Spectacular work! You completed ${completedTodayCount} reviews today. Your memory is secured.`
                  : 'No revisions due today. Relax or review studied topics in the Topics library!'}
              </p>
              <button
                id="empty-state-add-btn"
                onClick={() => setShowAddModal(true)}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-50 dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-semibold rounded-xl text-sm transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add New Topic
              </button>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {activeTopics.map((topic) => {
                const daysToExam = daysBetween(today, settings.examDate);
                const ageDays = daysBetween(topic.createdAt, today);
                const revNum = topic.history.filter((h) => h.rating !== 'Skip').length + 1;

                // Urgency helper
                const isOverdue = daysBetween(topic.nextRevisionAt, today) > 0;

                return (
                  <motion.div
                    key={topic.id}
                    layoutId={`topic-card-${topic.id}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, x: -100, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    id={`topic-card-${topic.id}`}
                    className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm hover:shadow-md transition-shadow duration-200 relative overflow-hidden"
                  >
                    {isOverdue && (
                      <div className="absolute top-0 left-0 right-0 h-1 bg-[#ba1a1a]" title="Overdue Topic" />
                    )}

                    <div className="flex justify-between items-start mb-2.5">
                      <div>
                        {/* Topic Title */}
                        <h3 className="text-lg font-bold text-[#1a1c1e] dark:text-zinc-50 tracking-tight leading-snug">
                          {topic.title}
                        </h3>
                        {topic.subject && (
                          <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 bg-[#f0f0f3] dark:bg-zinc-800 text-[#44474e] dark:text-zinc-300 text-[10px] font-bold rounded uppercase tracking-wide">
                            <BookOpen className="w-3 h-3 text-zinc-400" />
                            {topic.subject}
                          </span>
                        )}
                      </div>

                      <div className="text-right text-[11px] text-[#74777f] dark:text-zinc-400 font-medium">
                        <div>Rev #{revNum}</div>
                        <div className="mt-0.5">Added {ageDays}d ago</div>
                      </div>
                    </div>

                    {/* Tags and active due indicators */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-4">
                      <div className="bg-[#e8def8] dark:bg-zinc-800 px-2.5 py-1 rounded-full text-[10px] font-bold text-[#1d192b] dark:text-[#e8def8]">
                        Due Now
                      </div>
                      
                      {topic.nextRevisionAt && (
                        <div className="bg-[#fde0e0] dark:bg-zinc-950 px-2.5 py-1 rounded-full text-[10px] font-bold text-[#ba1a1a] dark:text-rose-400 border border-[#ba1a1a]/10">
                          Next: {topic.nextRevisionAt === today ? 'Today' : topic.nextRevisionAt}
                        </div>
                      )}

                      {topic.tags && topic.tags.map((tag, idx) => (
                        <span key={idx} className="inline-flex items-center gap-0.5 px-2 py-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/50 text-zinc-500 dark:text-zinc-400 text-[10px] font-medium rounded-full">
                          #{tag}
                        </span>
                      ))}
                    </div>

                    {/* Tactical spacing action grid */}
                    <div className="grid grid-cols-4 gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800/60 mt-4">
                      <button
                        id={`btn-complete-${topic.id}`}
                        onClick={() => onReview(topic.id, 'Complete')}
                        className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-[#0056d2] hover:bg-opacity-95 text-white font-bold text-xs shadow-md transition-all cursor-pointer text-center"
                        title="Standard interval completion"
                      >
                        Complete
                      </button>
                      
                      <button
                        id={`btn-skip-${topic.id}`}
                        onClick={() => onReview(topic.id, 'Skip')}
                        className="flex flex-col items-center justify-center py-3 px-2 rounded-xl border border-[#c4c6cf] dark:border-zinc-700 text-[#44474e] dark:text-zinc-300 font-bold text-xs bg-white dark:bg-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer text-center"
                        title="Reschedule for tomorrow (stage does not advance)"
                      >
                        Skip
                      </button>

                      <button
                        id={`btn-hard-${topic.id}`}
                        onClick={() => onReview(topic.id, 'Hard')}
                        className="flex flex-col items-center justify-center py-3 px-2 rounded-xl border border-[#ba1a1a] text-[#ba1a1a] font-bold text-xs bg-[#fffbfa] dark:bg-zinc-900/40 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition-all cursor-pointer text-center"
                        title="Reduce interval, review sooner"
                      >
                        Hard
                      </button>

                      <button
                        id={`btn-easy-${topic.id}`}
                        onClick={() => onReview(topic.id, 'Easy')}
                        className="flex flex-col items-center justify-center py-3 px-2 rounded-xl border border-[#2e6c00] text-[#2e6c00] font-bold text-xs bg-[#f8fff2] dark:bg-zinc-900/40 hover:bg-[#f8fff2]/85 dark:hover:bg-emerald-950/20 transition-all cursor-pointer text-center"
                        title="Extend interval, review later"
                      >
                        Easy
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Add Topic Drawer Modal */}
      <AnimatePresence>
        {showAddModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="fixed inset-0 z-50 bg-black"
            />
            <motion.div
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 rounded-t-[2.5rem] p-6 max-w-md mx-auto shadow-2xl"
            >
              {/* Handlebar */}
              <div className="w-12 h-1 bg-zinc-200 dark:bg-zinc-700 rounded-full mx-auto mb-6" />

              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mb-4 tracking-tight">
                Log Studied Topic
              </h2>

              <form onSubmit={handleAddSubmit} className="space-y-4">
                <div>
                  <label htmlFor="topic-title-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Topic Title (required)
                  </label>
                  <input
                    id="topic-title-input"
                    type="text"
                    value={newTitle}
                    onChange={(e) => {
                      setNewTitle(e.target.value);
                      setError('');
                    }}
                    placeholder="e.g. Battle of Haldighati"
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="topic-subject-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Subject (optional)
                  </label>
                  <input
                    id="topic-subject-input"
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="e.g. History"
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="topic-tags-input" className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5">
                    Tags (optional, comma-separated)
                  </label>
                  <input
                    id="topic-tags-input"
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="e.g. medieval, battles"
                    className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-900 dark:text-zinc-50 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium text-sm"
                  />
                </div>

                {error && (
                  <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 pt-3">
                  <button
                    id="add-topic-cancel-btn"
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="py-3 px-4 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-sm rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="add-topic-save-btn"
                    type="submit"
                    className="py-3 px-4 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-50 dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-bold text-sm rounded-xl transition-colors cursor-pointer"
                  >
                    Log Topic
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
