/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Award, ArrowRight } from 'lucide-react';

interface FirstLaunchProps {
  onComplete: (examName: string, examDate: string) => void;
}

export default function FirstLaunch({ onComplete }: FirstLaunchProps) {
  const [examName, setExamName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) {
      setError('Please enter your exam name.');
      return;
    }
    if (!examDate) {
      setError('Please select your exam date.');
      return;
    }

    const selectedDate = new Date(examDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate <= today) {
      setError('Exam date must be in the future.');
      return;
    }

    onComplete(examName.trim(), examDate);
  };

  return (
    <div id="first-launch-container" className="min-h-screen flex items-center justify-center bg-[#fdfcff] dark:bg-zinc-950 px-4 transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-8 shadow-sm relative overflow-hidden"
      >
        {/* Subtle decorative background stripe */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#0056d2]" />

        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-[#dbe1ff] dark:bg-zinc-850 rounded-xl mb-4 text-[#0056d2] dark:text-[#dbe1ff]">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 font-sans tracking-tight">
            Competitive Exam Prep
          </h1>
          <p className="text-xs text-[#74777f] dark:text-zinc-400 mt-2 font-medium leading-relaxed">
            An intelligent spaced repetition algorithm to remember every topic until your exam.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="exam-name-input" className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
              Exam Name
            </label>
            <div className="relative">
              <input
                id="exam-name-input"
                type="text"
                value={examName}
                onChange={(e) => {
                  setExamName(e.target.value);
                  setError('');
                }}
                placeholder="e.g. RAS Prelims 2027"
                className="w-full px-4 py-3 bg-zinc-50/50 dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2] transition-all font-semibold text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="exam-date-input" className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
              Exam Date
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-zinc-400">
                <Calendar className="w-5 h-5" />
              </div>
              <input
                id="exam-date-input"
                type="date"
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  setError('');
                }}
                className="w-full pl-12 pr-4 py-3 bg-zinc-50/50 dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2] transition-all font-semibold text-sm cursor-pointer"
              />
            </div>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="text-xs text-[#ba1a1a] dark:text-rose-400 font-bold"
            >
              {error}
            </motion.div>
          )}

          <button
            id="start-revision-btn"
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0056d2] text-white font-bold rounded-xl transition-all shadow-md active:scale-[0.98] group cursor-pointer text-sm"
          >
            Start Smart Revision
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-zinc-100 dark:border-zinc-800/60 text-center">
          <p className="text-xs text-[#74777f] dark:text-zinc-500 font-semibold font-mono uppercase tracking-wider">
            Zero distraction. Pure retention.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
