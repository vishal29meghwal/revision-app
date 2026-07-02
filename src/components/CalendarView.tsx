/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, BookOpen, Calendar as CalendarIcon, Sliders, CheckCircle } from 'lucide-react';
import { Topic, UserSettings } from '../types';
import { parseDate, formatDate, addDays, daysBetween } from '../utils/scheduler';

interface CalendarViewProps {
  topics: Topic[];
  settings: UserSettings;
  today: string;
}

export default function CalendarView({ topics, settings, today }: CalendarViewProps) {
  const todayDate = useMemo(() => parseDate(today), [today]);
  const [currentYear, setCurrentYear] = useState(todayDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(todayDate.getMonth()); // 0-indexed
  const [selectedDateStr, setSelectedDateStr] = useState(today);

  // Month names
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Navigation handlers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Calendar calculations
  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonth + 1, 0).getDate();
  }, [currentYear, currentMonth]);

  const firstDayIndex = useMemo(() => {
    return new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday
  }, [currentYear, currentMonth]);

  // Map of date string -> Topics scheduled for that day
  const dailyWorkload = useMemo(() => {
    const map: Record<string, Topic[]> = {};
    for (const t of topics) {
      const date = t.nextRevisionAt;
      if (!map[date]) {
        map[date] = [];
      }
      map[date].push(t);
    }
    return map;
  }, [topics]);

  // Generate calendar cells
  const calendarCells = useMemo(() => {
    const cells = [];
    
    // Add empty spacer cells for first day index
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ isSpacer: true, key: `spacer-${i}` });
    }

    // Add days of the month
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const mStr = String(currentMonth + 1).padStart(2, '0');
      const dStr = String(dayNum).padStart(2, '0');
      const dateStr = `${currentYear}-${mStr}-${dStr}`;
      
      const dayTopics = dailyWorkload[dateStr] || [];
      const isToday = dateStr === today;
      const isSelected = dateStr === selectedDateStr;

      cells.push({
        isSpacer: false,
        key: `day-${dayNum}`,
        dayNum,
        dateStr,
        isToday,
        isSelected,
        topics: dayTopics,
      });
    }

    return cells;
  }, [currentYear, currentMonth, daysInMonth, firstDayIndex, dailyWorkload, today, selectedDateStr]);

  // Selected date topics
  const selectedTopics = useMemo(() => {
    return dailyWorkload[selectedDateStr] || [];
  }, [dailyWorkload, selectedDateStr]);

  return (
    <div className="pb-24 max-w-md mx-auto px-4 mt-6">
      {/* Calendar Header Card */}
      <div id="calendar-card" className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50 font-sans tracking-tight">
            {monthNames[currentMonth]} {currentYear}
          </h2>
          <div className="flex gap-1.5">
            <button
              id="calendar-prev-month-btn"
              onClick={handlePrevMonth}
              className="p-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 text-zinc-600 dark:text-zinc-300 rounded-xl transition-all active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              id="calendar-next-month-btn"
              onClick={handleNextMonth}
              className="p-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 text-zinc-600 dark:text-zinc-300 rounded-xl transition-all active:scale-95 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Days of week labels */}
        <div className="grid grid-cols-7 gap-y-2 mb-4 text-center">
          {daysOfWeek.map((day) => (
            <span key={day} className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
              {day}
            </span>
          ))}
        </div>

        {/* Grid cells */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell) => {
            if (cell.isSpacer) {
              return <div key={cell.key} className="aspect-square" />;
            }

            const hasTopics = cell.topics && cell.topics.length > 0;
            const count = cell.topics ? cell.topics.length : 0;

            // Visual density styling for workloads matching the high density theme
            let workloadBg = '';
            if (hasTopics) {
              if (count >= 15) {
                workloadBg = 'bg-[#fde0e0] dark:bg-red-950/20 text-[#ba1a1a] dark:text-rose-400 border border-[#ba1a1a]/20';
              } else if (count >= 8) {
                workloadBg = 'bg-[#e8def8] dark:bg-zinc-800 text-[#1d192b] dark:text-[#e8def8] border border-[#dbe1ff]/20';
              } else {
                workloadBg = 'bg-[#f0f3fa] dark:bg-zinc-850 text-[#0056d2] dark:text-[#dbe1ff] border border-[#dce2f0]/30';
              }
            }

            return (
              <button
                key={cell.key}
                id={`calendar-day-${cell.dayNum}`}
                onClick={() => cell.dateStr && setSelectedDateStr(cell.dateStr)}
                className={`aspect-square flex flex-col items-center justify-center rounded-xl relative transition-all cursor-pointer group hover:scale-105 ${
                  cell.isSelected
                    ? 'bg-[#0056d2] text-white font-bold scale-105 shadow-sm'
                    : cell.isToday
                    ? 'bg-[#dbe1ff]/30 dark:bg-zinc-850 text-[#0056d2] dark:text-[#dbe1ff] border-2 border-[#0056d2] font-semibold'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/30'
                }`}
              >
                <span className="text-xs md:text-sm">{cell.dayNum}</span>

                {/* Revision count indicator */}
                {hasTopics && !cell.isSelected && (
                  <span className={`absolute bottom-1 px-1 rounded-sm text-[8px] font-mono font-black scale-90 leading-none ${workloadBg}`}>
                    {count}
                  </span>
                )}
                {hasTopics && cell.isSelected && (
                  <span className="absolute bottom-1 text-[8px] font-mono font-black scale-90 leading-none bg-white text-zinc-900 px-1 rounded-sm">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Agenda Container */}
      <div>
        <div className="flex items-center gap-2 mb-4 px-1">
          <CalendarIcon className="w-4 h-4 text-zinc-400" />
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200 tracking-tight font-sans">
            Agenda for {selectedDateStr === today ? 'Today' : selectedDateStr}
          </h3>
          <span className="text-xs font-mono font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 px-2 py-0.5 rounded-full ml-auto">
            {selectedTopics.length} {selectedTopics.length === 1 ? 'topic' : 'topics'}
          </span>
        </div>

        <AnimatePresence mode="popLayout">
          {selectedTopics.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center py-10 bg-zinc-50/50 dark:bg-zinc-900/10 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl p-6"
            >
              <CheckCircle className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
              <p className="text-xs text-zinc-400 dark:text-zinc-500">
                No revisions scheduled for this date.
              </p>
            </motion.div>
          ) : (
            <div className="space-y-2.5">
              {selectedTopics.map((topic) => {
                const daysToExam = daysBetween(selectedDateStr, settings.examDate);
                const isOverdue = daysBetween(topic.nextRevisionAt, today) > 0;

                return (
                  <motion.div
                    key={topic.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    id={`agenda-item-${topic.id}`}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800/70 rounded-2xl p-4 flex flex-col gap-2.5 shadow-xs relative"
                  >
                    {isOverdue && selectedDateStr === today && (
                      <div className="absolute top-0 bottom-0 left-0 w-1 bg-rose-500 rounded-l-2xl" />
                    )}

                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 leading-snug">
                          {topic.title}
                        </h4>
                        {topic.subject && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wide">
                            <BookOpen className="w-3 h-3 text-zinc-300 dark:text-zinc-600" />
                            {topic.subject}
                          </span>
                        )}
                      </div>

                      <div className="text-right flex flex-col items-end">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-400 dark:text-zinc-500 font-mono uppercase">
                          <Sliders className="w-3 h-3" />
                          Stage {topic.stage}
                        </span>
                        <span className="text-[9px] font-mono font-semibold text-zinc-400 dark:text-zinc-500 mt-0.5">
                          Exam -{daysToExam}d
                        </span>
                      </div>
                    </div>

                    {/* Passive recall protection guardrail info */}
                    {daysBetween(today, selectedDateStr) >= 1 && (
                      <div className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 bg-zinc-50 dark:bg-zinc-950/30 px-2.5 py-1.5 rounded-lg">
                        🔒 Spaced Repetition Active Recall locked until scheduled date.
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
