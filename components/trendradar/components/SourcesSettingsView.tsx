import React from 'react';
import {
  Settings,
  Database,
  Radio,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  Server
} from 'lucide-react';
import { NewsSource, UserPreferences } from '../types/index';
import { Sparkles, Compass } from 'lucide-react';

interface SourcesSettingsViewProps {
  sources: NewsSource[];
  onToggleSource: (id: string, enabled: boolean) => void;
  isSyncing: boolean;
  onSyncFeeds: () => void;
  stats: {
    totalArticles: number;
    activeSources: number;
    totalSources: number;
    lastIngestAt: string;
    isSupabaseConnected: boolean;
  } | null;
  userPreferences: UserPreferences | null;
  onRelaunchOnboarding: () => void;
}

export const SourcesSettingsView: React.FC<SourcesSettingsViewProps> = ({
  sources,
  onToggleSource,
  isSyncing,
  onSyncFeeds,
  stats,
  userPreferences,
  onRelaunchOnboarding
}) => {
  return (
    <div className="space-y-8 animate-in fade-in duration-150 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            News Ingestion Sources & Database Architecture
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Manage live RSS feeds, ingestion health, and your TrendRadar preferences
          </p>
        </div>

        <button
          onClick={onSyncFeeds}
          disabled={isSyncing}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors inline-flex items-center gap-1.5 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{isSyncing ? 'Synchronizing Feeds...' : 'Trigger Immediate Sync'}</span>
        </button>
      </div>

      {/* System Telemetry Strips */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            <span>Database Status</span>
            <Database className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <span>{stats?.isSupabaseConnected ? 'Supabase PostgreSQL' : 'Server Local Store'}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <p className="text-[11px] text-neutral-400 mt-1">
            {stats?.isSupabaseConnected ? 'Connected via @supabase/supabase-js' : 'Stores articles, preferences, bookmarks, and watchlists on this server'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            <span>Feed Health</span>
            <Radio className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-base font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {stats?.activeSources || 0} / {stats?.totalSources || 0} Feeds Active
          </div>
          <p className="text-[11px] text-neutral-400 mt-1">
            Last cycle: {stats?.lastIngestAt ? new Date(stats.lastIngestAt).toLocaleTimeString() : 'Recent'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-1">
            <span>Indexed Records</span>
            <Server className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-base font-bold text-neutral-900 dark:text-neutral-100 font-mono tabular-nums">
            {stats?.totalArticles || 0} Stories
          </div>
          <p className="text-[11px] text-neutral-400 mt-1">
            Deduplicated, classified & trend-scored
          </p>
        </div>
      </div>

      {/* User Onboarding & Personalization Card */}
      <section className="p-5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                User Onboarding & Feed Personalization
              </h2>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Customize your followed industries, prioritized geographic markets, and languages.
            </p>
          </div>

          <button
            onClick={onRelaunchOnboarding}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Relaunch Onboarding Wizard</span>
          </button>
        </div>

        {userPreferences && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800/80">
              <span className="text-[10px] uppercase font-semibold text-neutral-400 block mb-0.5">Primary Desk</span>
              <span className="font-bold text-neutral-800 dark:text-neutral-200 capitalize">
                {userPreferences.geography === 'india' ? '🇮🇳 India Desk' : '🌐 Global Desk'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800/80">
              <span className="text-[10px] uppercase font-semibold text-neutral-400 block mb-0.5">Tracked Sectors</span>
              <span className="font-bold font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
                {userPreferences.followedIndustries?.length || 0} Sectors Active
              </span>
            </div>

            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800/80">
              <span className="text-[10px] uppercase font-semibold text-neutral-400 block mb-0.5">Content Languages</span>
              <span className="font-bold font-mono text-neutral-800 dark:text-neutral-200">
                {(userPreferences.preferredLanguages || ['en']).map(l => l.toUpperCase()).join(', ')}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Sources Table */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
          Registered Ingestion Sources
        </h2>

        <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 font-semibold">
              <tr>
                <th className="p-3.5">Source Name</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Region</th>
                <th className="p-3.5">Health</th>
                <th className="p-3.5">Last Cycle</th>
                <th className="p-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {sources.map((src) => (
                <tr key={src.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                  <td className="p-3.5">
                    <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {src.name}
                    </div>
                    <div className="text-[11px] text-neutral-400 font-mono truncate max-w-xs">
                      {src.endpointUrl}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span className="font-mono uppercase text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                      {src.providerType}
                    </span>
                  </td>
                  <td className="p-3.5 capitalize text-neutral-600 dark:text-neutral-400">
                    {src.country}
                  </td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-1.5">
                      {src.healthStatus === 'healthy' && (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Healthy</span>
                        </>
                      )}
                      {src.healthStatus === 'degraded' && (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                          <span className="text-amber-600 dark:text-amber-400 font-medium">Degraded</span>
                        </>
                      )}
                      {src.healthStatus === 'error' && (
                        <>
                          <XCircle className="w-3.5 h-3.5 text-rose-500" />
                          <span className="text-rose-600 dark:text-rose-400 font-medium">Error</span>
                        </>
                      )}
                    </div>
                    {src.lastError && (
                      <p className="text-[10px] text-neutral-400 mt-0.5 truncate max-w-xs" title={src.lastError}>
                        {src.lastError}
                      </p>
                    )}
                  </td>
                  <td className="p-3.5 font-mono text-neutral-500 tabular-nums">
                    {src.lastFetchAt ? new Date(src.lastFetchAt).toLocaleTimeString() : 'Pending'}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => onToggleSource(src.id, !src.enabled)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                        src.enabled
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}
                    >
                      {src.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Local persistence note */}
      <section className="p-5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
        <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">TrendRadar data storage</h2>
        <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
          Feed articles, source settings, bookmarks, watchlists, and preferences are saved by the server. AI briefings and summaries use the configured Gemini service when available.
        </p>
      </section>
    </div>
  );
};
