/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  BarChart3, 
  TrendingUp, 
  Layers, 
  CheckCircle, 
  XCircle, 
  Activity, 
  Zap, 
  Award,
  Calendar,
  Sparkles,
  BookmarkCheck,
  Flame
} from 'lucide-react';
import { Topic, UserSettings } from '../types';
import { daysBetween, formatDate, parseDate, addDays } from '../utils/scheduler';

interface StatsViewProps {
  topics: Topic[];
  settings: UserSettings;
  today: string;
}

export default function StatsView({ topics, settings, today }: StatsViewProps) {
  // 1. Basic Counts
  const totalTopics = topics.length;
  const daysToExam = daysBetween(today, settings.examDate);

  const stats = useMemo(() => {
    let totalCompleted = 0;
    let totalSkipped = 0;
    let totalHard = 0;
    let totalEasy = 0;
    let totalReviews = 0;
    let revisedToday = 0;

    for (const topic of topics) {
      if (topic.lastRevisedAt === today) {
        // Count how many non-skip reviews were done today
        const hasTodayReview = topic.history.some((h) => h.date === today && h.rating !== 'Skip');
        if (hasTodayReview) revisedToday++;
      }

      for (const h of topic.history) {
        totalReviews++;
        if (h.rating === 'Complete') totalCompleted++;
        else if (h.rating === 'Skip') totalSkipped++;
        else if (h.rating === 'Hard') totalHard++;
        else if (h.rating === 'Easy') totalEasy++;
      }
    }

    // Pending Revisions due today or overdue (unscheduled / uncompleted)
    const pendingRevisions = topics.filter((t) => daysBetween(t.nextRevisionAt, today) >= 0).length;

    // Total successful reviews (everything except skips)
    const totalSuccessfulRevisions = totalCompleted + totalHard + totalEasy;

    // Completion percentage
    const completionPercentage = totalReviews > 0 
      ? Math.round((totalSuccessfulRevisions / totalReviews) * 100) 
      : 0;

    // Average reviews per topic
    const avgReviewsPerTopic = totalTopics > 0 
      ? Number((totalReviews / totalTopics).toFixed(1)) 
      : 0;

    return {
      revisedToday,
      pendingRevisions,
      totalCompleted,
      totalSkipped,
      totalHard,
      totalEasy,
      totalReviews,
      totalSuccessfulRevisions,
      completionPercentage,
      avgReviewsPerTopic,
    };
  }, [topics, today]);

  // Current Streak Calculation
  const currentStreak = useMemo(() => {
    let streak = 0;
    let checkDateStr = today;
    
    while (true) {
      const revisedOnDay = topics.some((t) => 
        t.history.some((h) => h.date === checkDateStr && h.rating !== 'Skip')
      );
      if (revisedOnDay) {
        streak++;
        checkDateStr = addDays(checkDateStr, -1);
      } else {
        if (checkDateStr === today) {
          checkDateStr = addDays(checkDateStr, -1);
          continue;
        }
        break;
      }
    }
    return streak;
  }, [topics, today]);

  // 2. Custom Graph A: Daily Completed Reviews (Last 7 Days)
  const last7DaysData = useMemo(() => {
    const data = [];
    // Go from 6 days ago to today (7 days)
    for (let i = 6; i >= 0; i--) {
      const dateStr = addDays(today, -i);
      const formattedLabel = parseDate(dateStr).toLocaleDateString('en-US', { weekday: 'short' });
      
      // Count reviews completed on this day (excluding Skips)
      let count = 0;
      for (const t of topics) {
        count += t.history.filter((h) => h.date === dateStr && h.rating !== 'Skip').length;
      }
      data.push({ label: formattedLabel, count });
    }
    return data;
  }, [topics, today]);

  // 3. Custom Graph B: Upcoming Revision Workload (Next 7 Days)
  const next7DaysData = useMemo(() => {
    const data = [];
    // Start from tomorrow
    for (let i = 1; i <= 7; i++) {
      const dateStr = addDays(today, i);
      const formattedLabel = parseDate(dateStr).toLocaleDateString('en-US', { weekday: 'short' });
      
      // Count topics scheduled for this day
      const count = topics.filter((t) => t.nextRevisionAt === dateStr).length;
      data.push({ label: formattedLabel, count });
    }
    return data;
  }, [topics, today]);

  // SVG Drawing Helpers for Custom charts
  const maxCompleted = Math.max(1, ...last7DaysData.map((d) => d.count));
  const maxUpcoming = Math.max(1, ...next7DaysData.map((d) => d.count));

  return (
    <div className="pb-24 max-w-md mx-auto px-4 mt-6">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight font-sans">
          Performance Analytics
        </h2>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
          Evidence-based retention tracker for exam preparation.
        </p>
      </div>

      {/* Grid of Key Metric Cards */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {/* Total Topics */}
        <div id="stat-total-topics" className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[#74777f] dark:text-zinc-450 mb-2">
            <Layers className="w-4 h-4 text-[#0056d2]" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Syllabus Size</span>
          </div>
          <p className="text-2xl font-black text-[#1a1c1e] dark:text-zinc-50 font-mono">
            {totalTopics}
          </p>
          <span className="text-[10px] text-[#74777f] dark:text-zinc-500 font-medium">
            total logged topics
          </span>
        </div>

        {/* Revised Today */}
        <div id="stat-revised-today" className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[#74777f] dark:text-zinc-450 mb-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Done Today</span>
          </div>
          <p className="text-2xl font-black text-[#1a1c1e] dark:text-zinc-50 font-mono">
            {stats.revisedToday}
          </p>
          <span className="text-[10px] text-[#74777f] dark:text-zinc-500 font-medium">
            successful recalls
          </span>
        </div>

        {/* Pending Revisions */}
        <div id="stat-pending-revisions" className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[#74777f] dark:text-zinc-450 mb-2">
            <Activity className="w-4 h-4 text-[#ba1a1a]" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Due / Pending</span>
          </div>
          <p className="text-2xl font-black text-[#1a1c1e] dark:text-zinc-50 font-mono">
            {stats.pendingRevisions}
          </p>
          <span className="text-[10px] text-[#74777f] dark:text-zinc-500 font-medium">
            topics awaiting review
          </span>
        </div>

        {/* Current Streak */}
        <div id="stat-streak" className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[#74777f] dark:text-zinc-450 mb-2">
            <Flame className="w-4 h-4 text-rose-500" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Study Streak</span>
          </div>
          <p className="text-2xl font-black text-[#1a1c1e] dark:text-zinc-50 font-mono">
            {currentStreak} <span className="text-xs text-[#74777f] font-sans font-medium">days</span>
          </p>
          <span className="text-[10px] text-[#74777f] dark:text-zinc-500 font-medium">
            consecutive study days
          </span>
        </div>
      </div>

      {/* Advanced metrics panel */}
      <div className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-6 space-y-4">
        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
          <Zap className="w-3.5 h-3.5 text-[#0056d2]" /> Spaced Repetition Ratios
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-bold block">RECALL QUALITY</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold text-zinc-900 dark:text-zinc-50 font-mono">{stats.completionPercentage}%</span>
            </div>
            <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full" 
                style={{ width: `${stats.completionPercentage}%` }}
              />
            </div>
            <span className="text-[9px] text-zinc-400 mt-1 block">Ratio of Easy/Complete to total reviews</span>
          </div>

          <div>
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-bold block">AVG REVIEWS/TOPIC</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold text-zinc-900 dark:text-zinc-50 font-mono">{stats.avgReviewsPerTopic}</span>
            </div>
            <span className="text-[9px] text-zinc-400 mt-1 block">Average study attempts per card</span>
          </div>
        </div>

        <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-4 grid grid-cols-4 gap-2 text-center text-xs font-mono">
          <div className="flex flex-col">
            <span className="text-zinc-400 text-[9px] uppercase font-bold">Easy</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-300 mt-0.5">{stats.totalEasy}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-zinc-400 text-[9px] uppercase font-bold">Done</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-300 mt-0.5">{stats.totalCompleted}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-zinc-400 text-[9px] uppercase font-bold">Hard</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-300 mt-0.5">{stats.totalHard}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-zinc-400 text-[9px] uppercase font-bold">Skip</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-300 mt-0.5">{stats.totalSkipped}</span>
          </div>
        </div>
      </div>

      {/* Chart 1: Completed Reviews over Past 7 Days (Custom SVG) */}
      <div id="chart-completed-reviews" className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
            <BookmarkCheck className="w-4 h-4 text-emerald-600" />
            Daily Completed Reviews
          </h3>
          <span className="text-[10px] text-zinc-400 font-mono">last 7 days</span>
        </div>

        {/* SVG Container */}
        <div className="h-40 w-full flex items-end">
          <svg className="w-full h-full" viewBox="0 0 300 120">
            {/* Draw Y-axis gridlines */}
            {[0, 0.5, 1.0].map((ratio, idx) => {
              const y = 10 + ratio * 85;
              const value = Math.round(maxCompleted - ratio * maxCompleted);
              return (
                <g key={idx}>
                  <line x1="25" y1={y} x2="295" y2={y} stroke="#e4e4e7" strokeDasharray="3 3" className="dark:stroke-zinc-800" />
                  <text x="5" y={y + 3} className="text-[8px] font-mono fill-zinc-400 font-semibold">{value}</text>
                </g>
              );
            })}

            {/* Draw Bars */}
            {last7DaysData.map((d, idx) => {
              const width = 24;
              const spacing = 36;
              const x = 32 + idx * spacing;
              const height = (d.count / maxCompleted) * 85;
              const y = 95 - height;

              return (
                <g key={idx} className="group">
                  {/* Hover tooltip or label */}
                  {d.count > 0 && (
                    <text x={x + width / 2} y={y - 5} textAnchor="middle" className="text-[9px] font-mono fill-zinc-900 dark:fill-zinc-200 font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                      {d.count}
                    </text>
                  )}
                  {/* Rounded bar */}
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={Math.max(2, height)}
                    rx="6"
                    className="fill-[#0056d2] dark:fill-zinc-100 hover:fill-[#ba1a1a] dark:hover:fill-rose-400 transition-colors duration-200 cursor-pointer"
                  />
                  {/* Axis Label */}
                  <text x={x + width / 2} y="112" textAnchor="middle" className="text-[9px] font-semibold fill-zinc-400 dark:fill-zinc-500 font-sans">
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Chart 2: Upcoming Workload (Custom SVG) */}
      <div id="chart-upcoming-workload" className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#0056d2]" />
            Upcoming Workload
          </h3>
          <span className="text-[10px] text-zinc-400 font-mono">next 7 days</span>
        </div>

        {/* SVG Container */}
        <div className="h-40 w-full flex items-end">
          <svg className="w-full h-full" viewBox="0 0 300 120">
            {/* Draw Y-axis gridlines */}
            {[0, 0.5, 1.0].map((ratio, idx) => {
              const y = 10 + ratio * 85;
              const value = Math.round(maxUpcoming - ratio * maxUpcoming);
              return (
                <g key={idx}>
                  <line x1="25" y1={y} x2="295" y2={y} stroke="#e4e4e7" strokeDasharray="3 3" className="dark:stroke-zinc-800" />
                  <text x="5" y={y + 3} className="text-[8px] font-mono fill-zinc-400 font-semibold">{value}</text>
                </g>
              );
            })}

            {/* Draw Bars */}
            {next7DaysData.map((d, idx) => {
              const width = 24;
              const spacing = 36;
              const x = 32 + idx * spacing;
              const height = (d.count / maxUpcoming) * 85;
              const y = 95 - height;

              // Workload density colors using our High Density palette
              let barColorClass = 'fill-[#f0f3fa] dark:fill-zinc-800/40';
              if (d.count >= 15) {
                barColorClass = 'fill-[#ba1a1a] dark:fill-rose-500';
              } else if (d.count >= 8) {
                barColorClass = 'fill-[#e8def8] dark:fill-zinc-700';
              } else if (d.count > 0) {
                barColorClass = 'fill-[#dbe1ff] dark:fill-[#0056d2]';
              }

              return (
                <g key={idx} className="group">
                  {/* Count Text */}
                  {d.count > 0 && (
                    <text x={x + width / 2} y={y - 5} textAnchor="middle" className="text-[9px] font-mono fill-zinc-900 dark:fill-zinc-200 font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                      {d.count}
                    </text>
                  )}
                  {/* Rounded bar */}
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={Math.max(2, height)}
                    rx="6"
                    className={`${barColorClass} cursor-pointer hover:opacity-85 transition-opacity duration-200`}
                  />
                  {/* Axis Label */}
                  <text x={x + width / 2} y="112" textAnchor="middle" className="text-[9px] font-semibold fill-zinc-400 dark:fill-zinc-500 font-sans">
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
