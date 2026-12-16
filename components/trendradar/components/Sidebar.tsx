import React from 'react';
import {
  LayoutDashboard,
  Newspaper,
  TrendingUp,
  Layers,
  Sparkles,
  Bookmark,
  BellRing,
  PenTool,
  Settings,
  Radio,
  ExternalLink
} from 'lucide-react';

export type NavTab =
  | 'overview'
  | 'latest_news'
  | 'trending'
  | 'industries'
  | 'ai_insights'
  | 'saved'
  | 'watchlists'
  | 'content_studio'
  | 'sources_settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  savedCount: number;
  activeTrendsCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  savedCount,
  activeTrendsCount,
  isOpenMobile,
  onCloseMobile
}) => {
  const navItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'latest_news', label: 'Latest News', icon: Newspaper },
    { id: 'trending', label: 'Trending Now', icon: TrendingUp, badge: activeTrendsCount },
    { id: 'industries', label: 'Industries', icon: Layers },
    { id: 'ai_insights', label: 'AI Insights', icon: Sparkles },
    { id: 'saved', label: 'Saved Stories', icon: Bookmark, badge: savedCount },
    { id: 'watchlists', label: 'Watchlists & Alerts', icon: BellRing },
    { id: 'content_studio', label: 'Content Studio', icon: PenTool },
    { id: 'sources_settings', label: 'Sources & Database', icon: Settings }
  ];

  const handleNavClick = (id: NavTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden backdrop-blur-xs"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed top-0 bottom-0 left-0 z-50 w-64 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex flex-col transition-transform duration-200 ease-in-out
        ${isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <span>TrendRadar</span>
                <span className="text-[10px] uppercase font-mono font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Global & India Intelligence</p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`
                  w-full flex items-center justify-between px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap
                  ${isActive
                    ? 'bg-neutral-100 dark:bg-neutral-800 text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }
                `}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-neutral-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`
                    text-[11px] font-mono tabular-nums px-1.5 py-0.2 rounded-full
                    ${isActive ? 'bg-indigo-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'}
                  `}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Area */}
        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 shrink-0 bg-neutral-50/50 dark:bg-neutral-950/40">
          <div className="p-3 rounded-lg border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900 text-xs">
            <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 mb-1">
              <span>Status</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">Live Feeds Active</span>
            </div>
            <div className="text-[11px] text-neutral-400">
              India & global RSS feeds · sync on demand
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
