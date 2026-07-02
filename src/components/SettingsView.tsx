/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Settings, 
  Calendar, 
  SlidersHorizontal, 
  Moon, 
  Sun, 
  Download, 
  Upload, 
  Cloud, 
  CloudLightning, 
  LogOut, 
  CheckCircle, 
  AlertCircle,
  Clock,
  Trash2
} from 'lucide-react';
import { UserSettings } from '../types';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (event: React.ChangeEvent<HTMLInputElement>) => void;
  googleUser: { email: string; name: string } | null;
  onGoogleLogin: () => void;
  onGoogleLogout: () => void;
  onGoogleBackup: () => void;
  onGoogleRestore: () => void;
  backupLoading: boolean;
  onResetData: () => void;
}

export default function SettingsView({
  settings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  googleUser,
  onGoogleLogin,
  onGoogleLogout,
  onGoogleBackup,
  onGoogleRestore,
  backupLoading,
  onResetData
}: SettingsViewProps) {
  const [examName, setExamName] = useState(settings.examName);
  const [examDate, setExamDate] = useState(settings.examDate);
  const [maxDailyRevisions, setMaxDailyRevisions] = useState(settings.maxDailyRevisions);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName.trim()) {
      setMessage({ type: 'error', text: 'Exam Name is required.' });
      return;
    }
    if (!examDate) {
      setMessage({ type: 'error', text: 'Exam Date is required.' });
      return;
    }

    onUpdateSettings({
      ...settings,
      examName: examName.trim(),
      examDate,
    });
    setMessage({ type: 'success', text: 'Exam scheduling updated successfully!' });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSaveDailyLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = Number(maxDailyRevisions);
    if (isNaN(limit) || limit < 1) {
      setMessage({ type: 'error', text: 'Daily limit must be at least 1.' });
      return;
    }

    onUpdateSettings({
      ...settings,
      maxDailyRevisions: limit,
    });
    setMessage({ type: 'success', text: 'Daily revision limit updated!' });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleThemeToggle = () => {
    const nextTheme = settings.theme === 'light' ? 'dark' : 'light';
    onUpdateSettings({
      ...settings,
      theme: nextTheme,
    });
  };

  return (
    <div className="pb-24 max-w-md mx-auto px-4 mt-6">
      {/* Title */}
      <div className="mb-5">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight font-sans">
          Preferences & Backup
        </h2>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
          Customize scheduling engine parameters and secure your data.
        </p>
      </div>

      {/* Global Toast Message */}
      {message && (
        <div id="settings-toast" className={`mb-4 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
          message.type === 'success' 
            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50' 
            : 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border border-rose-200/50'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* 1. Exam Configuration Card */}
      <div className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-4">
        <h3 className="text-sm font-bold text-[#0056d2] uppercase tracking-wider mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4" /> Exam Scheduling
        </h3>
        
        <form onSubmit={handleSaveExam} className="space-y-4">
          <div>
            <label htmlFor="settings-exam-name" className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1.5">
              Exam Name
            </label>
            <input
              id="settings-exam-name"
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="w-full px-3 py-2 border border-[#c4c6cf] dark:border-zinc-800 rounded-xl bg-zinc-50/50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2] transition-all"
            />
          </div>

          <div>
            <label htmlFor="settings-exam-date" className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1.5">
              Exam Target Date
            </label>
            <input
              id="settings-exam-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full px-3 py-2 border border-[#c4c6cf] dark:border-zinc-800 rounded-xl bg-zinc-50/50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2] transition-all cursor-pointer"
            />
          </div>

          <button
            id="save-exam-settings-btn"
            type="submit"
            className="w-full py-2.5 px-4 bg-[#0056d2] text-white font-bold text-xs rounded-xl shadow-md hover:bg-opacity-90 active:scale-95 transition-all cursor-pointer"
          >
            Update Scheduling Deadline
          </button>
        </form>
      </div>

      {/* 2. Algorithm Limit Card */}
      <div className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-4">
        <h3 className="text-sm font-bold text-[#0056d2] uppercase tracking-wider mb-4 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4" /> Burnout Prevention Limit
        </h3>

        <form onSubmit={handleSaveDailyLimit} className="space-y-4">
          <div>
            <label htmlFor="settings-daily-limit" className="block text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide mb-1.5">
              Maximum Daily Revisions
            </label>
            <div className="flex gap-2">
              <input
                id="settings-daily-limit"
                type="number"
                value={maxDailyRevisions}
                onChange={(e) => setMaxDailyRevisions(Number(e.target.value))}
                min="1"
                max="500"
                className="flex-1 px-3 py-2 border border-[#c4c6cf] dark:border-zinc-800 rounded-xl bg-zinc-50/50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#0056d2]/20 focus:border-[#0056d2] transition-all"
              />
              <span className="flex items-center text-xs text-zinc-400 font-medium font-sans px-2">
                topics
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 mt-2 leading-normal">
              Filters excess reviews into future slots using our balanced compression scale so you never face cognitive overload.
            </p>
          </div>

          <button
            id="save-limit-settings-btn"
            type="submit"
            className="w-full py-2.5 px-4 bg-[#0056d2] text-white font-bold text-xs rounded-xl shadow-md hover:bg-opacity-90 active:scale-95 transition-all cursor-pointer"
          >
            Update Revision Limit
          </button>
        </form>
      </div>

      {/* 3. Theme Toggle Card */}
      <div className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-4">
        <h3 className="text-sm font-bold text-[#0056d2] uppercase tracking-wider mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4" /> UI Personalization
        </h3>
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block">Color Theme</span>
            <span className="text-[10px] text-zinc-400">Switch between light and dark modes</span>
          </div>
          <button
            id="settings-theme-toggle-btn"
            onClick={handleThemeToggle}
            className="p-3 bg-zinc-50 dark:bg-zinc-850 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-[#c4c6cf] dark:border-zinc-700 rounded-2xl transition-colors cursor-pointer"
          >
            {settings.theme === 'light' ? (
              <Moon className="w-5 h-5 text-zinc-600 dark:text-zinc-300" />
            ) : (
              <Sun className="w-5 h-5 text-zinc-600 dark:text-zinc-300" />
            )}
          </button>
        </div>
      </div>

      {/* 4. Google Account Backup/Restore Card */}
      <div className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-4">
        <h3 className="text-sm font-bold text-[#0056d2] uppercase tracking-wider mb-3 flex items-center gap-2">
          <Cloud className="w-4 h-4" /> Cloud Synchronizer
        </h3>
        
        {googleUser ? (
          <div className="space-y-4">
            <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950/30 border border-zinc-100 dark:border-zinc-850 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50 block leading-tight">
                  {googleUser.name}
                </span>
                <span className="text-[10px] text-zinc-400 font-mono mt-0.5 block leading-none">
                  {googleUser.email}
                </span>
              </div>
              <button
                id="google-signout-btn"
                onClick={onGoogleLogout}
                className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors cursor-pointer"
                title="Disconnect Google Account"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="google-backup-btn"
                onClick={onGoogleBackup}
                disabled={backupLoading}
                className="flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl bg-[#0056d2] text-white font-bold text-xs shadow-md hover:bg-opacity-90 disabled:opacity-50 transition-all cursor-pointer"
              >
                <CloudLightning className="w-3.5 h-3.5" />
                {backupLoading ? 'Uploading...' : 'Cloud Backup'}
              </button>
              <button
                id="google-restore-btn"
                onClick={onGoogleRestore}
                disabled={backupLoading}
                className="flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-[#0056d2] text-[#0056d2] font-bold text-xs bg-[#dbe1ff]/30 hover:bg-[#dbe1ff]/60 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                {backupLoading ? 'Downloading...' : 'Cloud Restore'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-xs text-zinc-400 mb-4 leading-normal">
              Authorize secure backup/restore of revision history directly to your personal Google Drive in a sandbox file.
            </p>
            <button
              id="google-signin-btn"
              onClick={onGoogleLogin}
              disabled={backupLoading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-[#c4c6cf] dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" width="24" height="24">
                <g transform="matrix(1, 0, 0, 1, 0, 0)">
                  <path d="M21.35,11.1H12v2.7h5.38C16.88,15.22,14.8,16.5,12,16.5c-3.03,0-5.6-2.05-6.51-4.82a6.83,6.83,0,0,1,0-3.36C6.4,5.55,8.97,3.5,12,3.5c1.83,0,3.31.65,4.42,1.72L18.47,3.1C16.85,1.5,14.65,0.5,12,0.5a11,11,0,0,0,0,22c6.15,0,11-4.4,11-11A9.76,9.76,0,0,0,21.35,11.1Z" fill="#ea4335" />
                </g>
              </svg>
              <span>Connect Google Drive Backup</span>
            </button>
          </div>
        )}
      </div>

      {/* 5. Manual Files Backup/Restore Card */}
      <div className="bg-white dark:bg-zinc-900 border border-[#c4c6cf] dark:border-zinc-800 rounded-[24px] p-5 shadow-sm mb-4">
        <h3 className="text-sm font-bold text-[#0056d2] uppercase tracking-wider mb-3 flex items-center gap-2">
          <Download className="w-4 h-4" /> Offline Syllabus Portability
        </h3>
        <p className="text-xs text-zinc-400 mb-4 leading-normal">
          Export your spaced repetition syllabus file or restore it manually from another browser.
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            id="export-backup-btn"
            onClick={onExportBackup}
            className="flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-[#c4c6cf] dark:border-zinc-800 text-[#44474e] dark:text-zinc-300 font-bold text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>

          <label
            id="import-backup-label"
            htmlFor="import-backup-file"
            className="flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl border border-[#c4c6cf] dark:border-zinc-800 text-[#44474e] dark:text-zinc-300 font-bold text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer text-center"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
            <input
              id="import-backup-file"
              type="file"
              accept=".json"
              onChange={onImportBackup}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* 6. Danger Zone Card */}
      <div className="bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-950/50 rounded-[24px] p-5 shadow-sm">
        <h3 className="text-sm font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Trash2 className="w-4 h-4" /> Danger Zone
        </h3>
        <p className="text-xs text-zinc-400 mb-4 leading-normal">
          Irreversibly erase your entire spaced repetition syllabus database and all stats tracking histories.
        </p>
        <button
          id="reset-syllabus-data-btn"
          onClick={onResetData}
          className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 font-bold text-xs rounded-xl transition-all cursor-pointer text-center"
        >
          Factory Reset Database
        </button>
      </div>
    </div>
  );
}
