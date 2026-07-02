/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CheckSquare, Calendar, Folder, BarChart3, Settings } from 'lucide-react';

export type TabType = 'today' | 'calendar' | 'topics' | 'statistics' | 'settings';

interface NavigationProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  todayCount: number;
}

export default function Navigation({ activeTab, onChangeTab, todayCount }: NavigationProps) {
  const tabs = [
    { id: 'today' as TabType, label: 'Today', icon: CheckSquare, badge: todayCount },
    { id: 'calendar' as TabType, label: 'Calendar', icon: Calendar },
    { id: 'topics' as TabType, label: 'Topics', icon: Folder },
    { id: 'statistics' as TabType, label: 'Stats', icon: BarChart3 },
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
  ];

  return (
    <nav
      id="app-navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#f0f3fa]/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-[#dce2f0] dark:border-zinc-800 px-4 py-2 pb-safe md:top-0 md:bottom-auto md:border-t-0 md:border-b transition-all duration-300"
    >
      <div className="max-w-md mx-auto flex justify-between items-center md:max-w-5xl">
        <div className="hidden md:flex items-center gap-2">
          <span className="text-sm font-semibold text-[#1a1c1e] dark:text-zinc-200 tracking-tight font-sans">
            Spaced Revision
          </span>
          <div className="w-1.5 h-1.5 rounded-full bg-[#0056d2] dark:bg-zinc-100" />
        </div>

        <div className="flex justify-around w-full md:w-auto md:gap-8 md:justify-end">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => onChangeTab(tab.id)}
                className="flex flex-col items-center justify-center py-1.5 px-3 min-w-[64px] rounded-2xl relative transition-all group cursor-pointer"
              >
                {/* Active Highlight Capsule */}
                {isActive && (
                  <div className="absolute inset-x-1 inset-y-0.5 bg-[#dbe1ff] dark:bg-zinc-800 rounded-full -z-10" />
                )}

                <div className="relative">
                  <Icon
                    className={`w-5 h-5 transition-transform duration-200 group-hover:scale-105 ${
                      isActive
                        ? 'text-[#00174b] dark:text-[#dbe1ff]'
                        : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-600 dark:group-hover:text-zinc-300'
                    }`}
                  />
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 bg-[#ba1a1a] text-white font-mono text-[9px] font-bold h-4 min-w-4 px-1 rounded-full flex items-center justify-center animate-pulse border border-white dark:border-zinc-900">
                      {tab.badge}
                    </span>
                  )}
                </div>

                <span
                  className={`text-[10px] md:text-xs mt-1 font-semibold tracking-wide transition-colors ${
                    isActive
                      ? 'text-[#00174b] dark:text-[#dbe1ff]'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
