/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/// <reference types="vite/client" />

import { useState, useEffect, useMemo, ChangeEvent } from 'react';
import { Topic, UserSettings, RevisionHistory } from './types';
import { 
  formatDate, 
  calculateNextInterval, 
  balanceWorkload, 
  regenerateSchedules 
} from './utils/scheduler';

import Navigation, { TabType } from './components/Navigation';
import FirstLaunch from './components/FirstLaunch';
import TodayView from './components/TodayView';
import CalendarView from './components/CalendarView';
import TopicsView from './components/TopicsView';
import StatsView from './components/StatsView';
import SettingsView from './components/SettingsView';

import { Plus, SlidersHorizontal, Flame } from 'lucide-react';

const LOCAL_TOPICS_KEY = 'spaced_repetition_topics_v1';
const LOCAL_SETTINGS_KEY = 'spaced_repetition_settings_v1';
const GOOGLE_TOKEN_KEY = 'spaced_repetition_google_token';

// Read Client ID from env, fallback to placeholder if not yet provisioned
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '104786737385-a7r47t0gmev72e6mghofm0m7l7e6j8df.apps.googleusercontent.com';

export default function App() {
  // 1. Core State
  const [topics, setTopics] = useState<Topic[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    examName: '',
    examDate: '',
    maxDailyRevisions: 50,
    theme: 'light',
  });
  const [isFirstLaunch, setIsFirstLaunch] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('today');
  const [today, setToday] = useState<string>('');

  // 2. Google Backup State
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<{ email: string; name: string } | null>(null);
  const [backupLoading, setBackupLoading] = useState(false);

  // Set today's date in local YYYY-MM-DD
  useEffect(() => {
    const d = new Date();
    setToday(formatDate(d));
  }, []);

  // 3. Load initial data from localStorage
  useEffect(() => {
    const savedTopics = localStorage.getItem(LOCAL_TOPICS_KEY);
    const savedSettings = localStorage.getItem(LOCAL_SETTINGS_KEY);
    const savedToken = localStorage.getItem(GOOGLE_TOKEN_KEY);

    if (savedSettings) {
      try {
        const parsedSettings = JSON.parse(savedSettings);
        setSettings(parsedSettings);
        setIsFirstLaunch(false);
      } catch (e) {
        console.error('Error parsing settings', e);
      }
    }

    if (savedTopics) {
      try {
        setTopics(JSON.parse(savedTopics));
      } catch (e) {
        console.error('Error parsing topics', e);
      }
    }

    if (savedToken) {
      setGoogleToken(savedToken);
    }
  }, []);

  // 4. Handle Theme Class Sync on root element
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  // 5. Google Auth Profile Checker
  useEffect(() => {
    if (googleToken) {
      fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${googleToken}` },
      })
        .then((res) => {
          if (!res.ok) {
            throw new Error('Token expired or invalid');
          }
          return res.json();
        })
        .then((data) => {
          setGoogleUser({ email: data.email, name: data.name });
        })
        .catch((err) => {
          console.error('Google profile fetch error:', err);
          handleGoogleLogout();
        });
    }
  }, [googleToken]);

  // 6. Popup callback and direct redirect detection
  useEffect(() => {
    // 6a. Check if loaded as an OAuth popup redirect callback
    const hash = window.location.hash;
    if (hash) {
      const params = new URLSearchParams(hash.substring(1));
      const accessToken = params.get('access_token');
      if (accessToken) {
        if (window.opener) {
          // Communicate token back to original tab and self-destruct
          window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', token: accessToken }, '*');
          window.close();
        } else {
          // Direct fallback
          setGoogleToken(accessToken);
          localStorage.setItem(GOOGLE_TOKEN_KEY, accessToken);
          window.location.hash = '';
        }
      }
    }

    // 6b. Listen for message from spawned popup
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('ai.studio')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data.token) {
        setGoogleToken(event.data.token);
        localStorage.setItem(GOOGLE_TOKEN_KEY, event.data.token);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // 7. Data State Mutation and Persistence Helpers
  const saveTopics = (newTopics: Topic[]) => {
    setTopics(newTopics);
    localStorage.setItem(LOCAL_TOPICS_KEY, JSON.stringify(newTopics));
  };

  const saveSettings = (newSettings: UserSettings) => {
    // If exam date changed, trigger reschedule recalculation
    if (settings.examDate && newSettings.examDate !== settings.examDate) {
      const rescheduled = regenerateSchedules(topics, newSettings.examDate, today);
      saveTopics(rescheduled);
    }
    setSettings(newSettings);
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(newSettings));
  };

  const handleFirstLaunchComplete = (examName: string, examDate: string) => {
    const initSettings: UserSettings = {
      examName,
      examDate,
      maxDailyRevisions: 50,
      theme: 'light',
    };
    setSettings(initSettings);
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(initSettings));
    setIsFirstLaunch(false);
  };

  // 8. Core Revision Handlers (Algorithms)
  const handleReview = (topicId: string, rating: 'Complete' | 'Hard' | 'Easy' | 'Skip') => {
    const updated = topics.map((t) => {
      if (t.id !== topicId) return t;

      const stageBefore = t.stage;
      const { interval, stageAfter } = calculateNextInterval(
        stageBefore,
        rating,
        t.createdAt,
        today,
        settings.examDate
      );

      // Determine target review date
      let targetDate = formatDate(new Date());
      if (rating !== 'Skip') {
        targetDate = rescheduleDate(today, interval);
      } else {
        targetDate = rescheduleDate(today, 1); // skip pushes to tomorrow
      }

      const historyEntry: RevisionHistory = {
        date: today,
        rating,
        stageBefore,
        stageAfter,
        intervalCalculated: interval,
      };

      const revisedTopic: Topic = {
        ...t,
        stage: stageAfter,
        lastRevisedAt: today,
        nextRevisionAt: targetDate,
        history: [...t.history, historyEntry],
      };

      return revisedTopic;
    });

    // Run active workload balancing to smooth the revision schedule automatically
    const balancedList = updated.map((t) => {
      if (t.id === topicId && rating !== 'Skip') {
        // Balance only the modified card
        const finalDate = balanceWorkload(t.nextRevisionAt, updated.filter((x) => x.id !== topicId), settings.examDate, today);
        return { ...t, nextRevisionAt: finalDate };
      }
      return t;
    });

    saveTopics(balancedList);
  };

  const rescheduleDate = (currentDate: string, daysToAdd: number): string => {
    const [year, month, day] = currentDate.split('-').map(Number);
    const d = new Date(year, month - 1, day, 12, 0, 0, 0);
    d.setDate(d.getDate() + daysToAdd);
    return formatDate(d);
  };

  // 9. Topic CRUD actions
  const handleAddTopic = (topicData: { title: string; subject?: string; tags?: string[] }) => {
    const newTopic: Topic = {
      id: `topic_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: topicData.title,
      subject: topicData.subject,
      tags: topicData.tags,
      createdAt: today,
      lastRevisedAt: null,
      nextRevisionAt: today, // Schedule for immediately today
      stage: 0,
      history: [],
    };
    saveTopics([...topics, newTopic]);
  };

  const handleEditTopic = (id: string, updatedData: { title: string; subject?: string; tags?: string[] }) => {
    const updated = topics.map((t) => {
      if (t.id === id) {
        return {
          ...t,
          title: updatedData.title,
          subject: updatedData.subject,
          tags: updatedData.tags,
        };
      }
      return t;
    });
    saveTopics(updated);
  };

  const handleDeleteTopic = (id: string) => {
    const filtered = topics.filter((t) => t.id !== id);
    saveTopics(filtered);
  };

  // 10. Portability Handlers (JSON backup files)
  const handleExportBackup = () => {
    const backupData = {
      topics,
      settings,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spaced_repetition_backup_${today}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (Array.isArray(data.topics) && data.settings) {
          saveTopics(data.topics);
          saveSettings(data.settings);
          alert('Syllabus database successfully restored!');
        } else {
          alert('Invalid backup file format.');
        }
      } catch (err) {
        console.error(err);
        alert('Failed to parse backup file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetData = () => {
    if (window.confirm('CRITICAL WARNING: This will permanently delete your entire revision syllabus history and stats metrics. Are you absolutely sure?')) {
      localStorage.removeItem(LOCAL_TOPICS_KEY);
      localStorage.removeItem(LOCAL_SETTINGS_KEY);
      setTopics([]);
      setSettings({
        examName: '',
        examDate: '',
        maxDailyRevisions: 50,
        theme: 'light',
      });
      setIsFirstLaunch(true);
      setActiveTab('today');
    }
  };

  // 11. Google OAuth Authentication and Google Drive API Module
  const handleGoogleLogin = () => {
    const redirectUri = window.location.origin;
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent('https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email')}`;
    
    // Open in popup directly to keep user flow inside iframe undisturbed
    const authWindow = window.open(authUrl, 'google_oauth_popup', 'width=550,height=650');
    if (!authWindow) {
      alert('OAuth popup was blocked. Please enable popups for this app to sync.');
    }
  };

  const handleGoogleLogout = () => {
    setGoogleToken(null);
    setGoogleUser(null);
    localStorage.removeItem(GOOGLE_TOKEN_KEY);
  };

  // Search, Create, or Update backup on Google Drive
  const handleGoogleBackup = async () => {
    if (!googleToken) return;
    setBackupLoading(true);

    try {
      // Step 1: Query for existing file named 'spaced_repetition_backup.json'
      const searchRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=name='spaced_repetition_backup.json' and trashed=false`,
        {
          headers: { Authorization: `Bearer ${googleToken}` },
        }
      );
      if (!searchRes.ok) throw new Error('Failed to query Google Drive files');
      const searchData = await searchRes.json();
      const files = searchData.files || [];

      const backupContent = JSON.stringify({
        topics,
        settings,
        backedUpAt: new Date().toISOString(),
      }, null, 2);

      if (files.length > 0) {
        // Step 2a: Update existing file contents
        const fileId = files[0].id;
        const updateRes = await fetch(
          `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${googleToken}`,
              'Content-Type': 'application/json',
            },
            body: backupContent,
          }
        );
        if (!updateRes.ok) throw new Error('Failed to update Google Drive backup file');
        alert('Syllabus cloud backup updated successfully!');
      } else {
        // Step 2b: Create metadata for a new file
        const createMetaRes = await fetch(
          'https://www.googleapis.com/drive/v3/files',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${googleToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: 'spaced_repetition_backup.json',
              mimeType: 'application/json',
            }),
          }
        );
        if (!createMetaRes.ok) throw new Error('Failed to initialize Google Drive file metadata');
        const fileMeta = await createMetaRes.json();

        // Step 3: Populate contents of newly created file
        const uploadContentRes = await fetch(
          `https://www.googleapis.com/upload/drive/v3/files/${fileMeta.id}?uploadType=media`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${googleToken}`,
              'Content-Type': 'application/json',
            },
            body: backupContent,
          }
        );
        if (!uploadContentRes.ok) throw new Error('Failed to upload cloud backup contents');
        alert('Syllabus cloud backup created successfully!');
      }
    } catch (err: any) {
      console.error(err);
      alert(`Cloud backup failed: ${err.message}`);
    } finally {
      setBackupLoading(false);
    }
  };

  const handleGoogleRestore = async () => {
    if (!googleToken) return;
    setBackupLoading(true);

    try {
      // Step 1: Query for file named 'spaced_repetition_backup.json'
      const searchRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=name='spaced_repetition_backup.json' and trashed=false`,
        {
          headers: { Authorization: `Bearer ${googleToken}` },
        }
      );
      if (!searchRes.ok) throw new Error('Failed to find Google Drive file list');
      const searchData = await searchRes.json();
      const files = searchData.files || [];

      if (files.length === 0) {
        alert('No backup file found on your Google Drive. Upload a backup first!');
        return;
      }

      // Step 2: Download file content
      const fileId = files[0].id;
      const downloadRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
        {
          headers: { Authorization: `Bearer ${googleToken}` },
        }
      );
      if (!downloadRes.ok) throw new Error('Failed to download Google Drive backup');
      const data = await downloadRes.json();

      if (Array.isArray(data.topics) && data.settings) {
        saveTopics(data.topics);
        saveSettings(data.settings);
        alert('Syllabus successfully restored from Google Drive cloud!');
      } else {
        alert('Invalid cloud backup file structure.');
      }
    } catch (err: any) {
      console.error(err);
      alert(`Cloud restore failed: ${err.message}`);
    } finally {
      setBackupLoading(false);
    }
  };

  // Helper stats for Today tab badge counter
  const allDueTopicsCount = useMemo(() => {
    const todayStr = formatDate(new Date());
    return topics.filter((t) => {
      const isDue = (t.nextRevisionAt.localeCompare(todayStr) <= 0);
      return isDue;
    }).length;
  }, [topics, today]);

  const activeDueTopicsCount = useMemo(() => {
    return Math.min(allDueTopicsCount, settings.maxDailyRevisions);
  }, [allDueTopicsCount, settings.maxDailyRevisions]);

  if (isFirstLaunch) {
    return <FirstLaunch onComplete={handleFirstLaunchComplete} />;
  }

  const daysToExam = settings.examDate ? Math.max(0, rescheduleDate(settings.examDate, 0).localeCompare(today) >= 0 ? 1 : 0) : 0;
  
  // Calculate exact days remaining
  const daysRemaining = settings.examDate ? (() => {
    const exam = new Date(settings.examDate);
    const curr = new Date(today);
    const diff = exam.getTime() - curr.getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  })() : 0;

  // Render sub-components based on activeTab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'today':
        return (
          <TodayView 
            topics={topics} 
            settings={settings} 
            today={today} 
            onReview={handleReview} 
            onAddTopic={handleAddTopic} 
          />
        );
      case 'calendar':
        return <CalendarView topics={topics} settings={settings} today={today} />;
      case 'topics':
        return (
          <TopicsView 
            topics={topics} 
            onAddTopic={handleAddTopic} 
            onEditTopic={handleEditTopic} 
            onDeleteTopic={handleDeleteTopic} 
          />
        );
      case 'statistics':
        return <StatsView topics={topics} settings={settings} today={today} />;
      case 'settings':
        return (
          <SettingsView 
            settings={settings}
            onUpdateSettings={saveSettings}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            googleUser={googleUser}
            onGoogleLogin={handleGoogleLogin}
            onGoogleLogout={handleGoogleLogout}
            onGoogleBackup={handleGoogleBackup}
            onGoogleRestore={handleGoogleRestore}
            backupLoading={backupLoading}
            onResetData={handleResetData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col min-h-screen w-full bg-[#fdfcff] dark:bg-zinc-950 text-[#1a1c1e] dark:text-zinc-50 font-sans transition-colors duration-300">
      
      {/* High Density Header Section */}
      <header className="flex items-center justify-between px-6 py-5 border-b border-[#e1e2e5] dark:border-zinc-800 shadow-sm bg-white dark:bg-zinc-900 transition-colors duration-300">
        <div>
          <h1 className="text-xl font-bold text-[#1a1c1e] dark:text-zinc-50 tracking-tight leading-snug">
            {settings.examName || 'Revision Engine'}
          </h1>
          <p className="text-xs font-semibold text-[#74777f] dark:text-zinc-400 mt-1 flex items-center gap-1">
            <span>Exam Focus</span>
            <span>•</span>
            <span className="text-[#ba1a1a] dark:text-rose-400 font-bold">
              {daysRemaining > 0 ? `${daysRemaining} Days Remaining` : 'Exam Day!'}
            </span>
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Daily Goal Box */}
          <div className="bg-[#dbe1ff] dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-[#0056d2]/10 dark:border-zinc-700/50 flex flex-col items-center min-w-[75px]">
            <span className="text-[9px] font-bold text-[#0056d2] dark:text-[#dbe1ff] uppercase tracking-wider leading-none">Daily Goal</span>
            <p className="text-sm font-black text-zinc-900 dark:text-zinc-100 font-mono mt-1 leading-none">
              {topics.filter((t) => t.lastRevisedAt === today && t.history.filter(h => h.date === today && h.rating !== 'Skip').length > 0).length} / {settings.maxDailyRevisions}
            </p>
          </div>
          
          {/* Header Plus Button */}
          {activeTab !== 'settings' && activeTab !== 'statistics' && (
            <button 
              id="header-shortcut-plus-btn"
              onClick={() => {
                // If on Today tab or Topics tab, open modal inside them (already handles via their UI or custom trigger)
                // We'll set the active tab to topics and open modal or simply alert the tab's handle add modal
                if (activeTab === 'today' || activeTab === 'topics') {
                  const addBtn = document.getElementById('add-topic-header-btn') || document.getElementById('add-topic-library-btn');
                  if (addBtn) addBtn.click();
                } else {
                  setActiveTab('topics');
                  setTimeout(() => {
                    const addBtn = document.getElementById('add-topic-library-btn');
                    if (addBtn) addBtn.click();
                  }, 150);
                }
              }}
              className="h-10 w-10 rounded-full bg-[#0056d2] dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-900 shadow-md hover:bg-opacity-95 active:scale-95 transition-all cursor-pointer"
              title="Add New Topic Shortcut"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}
        </div>
      </header>

      {/* Main Scrollable Content Area */}
      <main className="flex-1 overflow-y-auto bg-[#fdfcff] dark:bg-zinc-950 transition-colors duration-300">
        {renderTabContent()}
      </main>

      {/* Bottom Navigation styled with High Density theme */}
      <Navigation 
        activeTab={activeTab} 
        onChangeTab={setActiveTab} 
        todayCount={activeDueTopicsCount} 
      />
    </div>
  );
}
