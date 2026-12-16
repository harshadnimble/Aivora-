import React from 'react';
import {
  Search,
  Globe,
  Sun,
  Moon,
  RefreshCw,
  Menu,
  Check,
  User,
  SlidersHorizontal
} from 'lucide-react';
import { Geography, TimeWindow, Industry } from '../types/index';

interface TopNavProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedGeography: Geography;
  onGeographyChange: (geo: Geography) => void;
  selectedIndustry: string;
  onIndustryChange: (ind: string) => void;
  selectedTimeWindow: TimeWindow;
  onTimeWindowChange: (tw: TimeWindow) => void;
  industries: Industry[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isSyncing: boolean;
  onSyncFeeds: () => void;
  onToggleMobileMenu: () => void;
  onRelaunchOnboarding?: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  searchQuery,
  onSearchChange,
  selectedGeography,
  onGeographyChange,
  selectedIndustry,
  onIndustryChange,
  selectedTimeWindow,
  onTimeWindowChange,
  industries,
  theme,
  onToggleTheme,
  isSyncing,
  onSyncFeeds,
  onToggleMobileMenu,
  onRelaunchOnboarding
}) => {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Toggle & Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-lg">
        <button
          onClick={onToggleMobileMenu}
          className="p-2 -ml-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 lg:hidden"
          aria-label="Open mobile navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search news, brands, topics, Indian markets, AI..."
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-neutral-100 dark:bg-neutral-800/80 border border-transparent focus:border-indigo-500 focus:bg-white dark:focus:bg-neutral-900 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 outline-none transition-all"
          />
        </div>
      </div>

      {/* Right Controls: Filters, Sync, Theme, Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Geography Selector */}
        <div className="hidden sm:flex items-center text-xs border border-neutral-200 dark:border-neutral-800 rounded-lg p-0.5 bg-neutral-50 dark:bg-neutral-800/50">
          <button
            onClick={() => onGeographyChange('india')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
              selectedGeography === 'india'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            🇮🇳 India
          </button>
          <button
            onClick={() => onGeographyChange('global')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
              selectedGeography === 'global'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            🌐 Global
          </button>
          <button
            onClick={() => onGeographyChange('all')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
              selectedGeography === 'all'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs font-semibold'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            All
          </button>
        </div>

        {/* Time Window Selector */}
        <select
          value={selectedTimeWindow}
          onChange={(e) => onTimeWindowChange(e.target.value as TimeWindow)}
          className="hidden md:block text-xs bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/60 rounded-lg px-2.5 py-1.5 text-neutral-700 dark:text-neutral-200 outline-none cursor-pointer"
        >
          <option value="24h">Last 24 Hours</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
        </select>

        {/* Manual Feed Sync */}
        <button
          onClick={onSyncFeeds}
          disabled={isSyncing}
          className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
          title="Fetch latest verified RSS & API news"
          aria-label="Refresh news feeds"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-indigo-600' : ''}`} />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User Profile Avatar with Setup Wizard Trigger */}
        <div className="flex items-center gap-2 pl-2 border-l border-neutral-200 dark:border-neutral-800">
          <button
            onClick={onRelaunchOnboarding}
            className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 hover:ring-2 hover:ring-indigo-500/50 flex items-center justify-center text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            title="Account & Personalization Wizard"
            aria-label="Account & Personalization Wizard"
          >
            HN
          </button>
        </div>
      </div>
    </header>
  );
};
