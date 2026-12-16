import React, { useState } from 'react';
import {
  BellRing,
  Plus,
  Trash2,
  AlertCircle,
  ExternalLink,
  Sparkles,
  Layers
} from 'lucide-react';
import { Watchlist, Article } from '../types/index';

interface WatchlistsViewProps {
  watchlists: Watchlist[];
  onCreateWatchlist: (data: { name: string; queryKeywords: string[]; alertThreshold: number }) => void;
  onDeleteWatchlist: (id: string) => void;
  onOpenArticleSummary: (article: Article) => void;
}

export const WatchlistsView: React.FC<WatchlistsViewProps> = ({
  watchlists,
  onCreateWatchlist,
  onDeleteWatchlist,
  onOpenArticleSummary
}) => {
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('');
  const [alertThreshold, setAlertThreshold] = useState(75);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const splitKeywords = keywords.split(',').map(k => k.trim()).filter(Boolean);
    if (!name.trim() || splitKeywords.length === 0) return;

    onCreateWatchlist({
      name: name.trim(),
      queryKeywords: splitKeywords,
      alertThreshold
    });

    setName('');
    setKeywords('');
    setShowModal(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Custom Watchlists & Momentum Alerts
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Track high-conviction entities, proprietary keywords, and get notified when trend scores surge
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors inline-flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>New Watchlist</span>
        </button>
      </div>

      {/* Watchlists Grid */}
      {watchlists.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-8">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-400 mx-auto flex items-center justify-center">
            <BellRing className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            No watchlists created yet.
          </p>
          <p className="text-xs text-neutral-500">
            Create your first watchlist to monitor specific keywords like "TSMC 2nm", "Zepto", or "RBI Interest Rates".
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create Watchlist</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {watchlists.map((wl) => (
            <div
              key={wl.id}
              className="p-5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col justify-between shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                      <BellRing className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                      {wl.name}
                    </h3>
                  </div>
                  <button
                    onClick={() => onDeleteWatchlist(wl.id)}
                    className="p-1 text-neutral-400 hover:text-rose-600 transition-colors"
                    title="Delete watchlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Keywords */}
                <div className="flex flex-wrap gap-1.5 my-3">
                  {wl.queryKeywords.map((kw, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono"
                    >
                      {kw}
                    </span>
                  ))}
                </div>

                <div className="p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800 text-xs flex items-center justify-between">
                  <span className="text-neutral-500">Alert Trigger:</span>
                  <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                    Trend Score &ge; {wl.alertThreshold}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                <span className="text-neutral-500">
                  <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100">{wl.matchedArticlesCount || 0}</span> stories matched
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  Active Probing
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Watchlist Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
              Create Custom Watchlist
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Watchlist Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sovereign AI Compute & GPUs"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Keywords (comma separated)
                </label>
                <input
                  type="text"
                  required
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g. GPU, IndiaAI, MeitY, Blackwell, TSMC"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Alert Momentum Threshold (0-100): {alertThreshold}
                </label>
                <input
                  type="range"
                  min="50"
                  max="95"
                  value={alertThreshold}
                  onChange={(e) => setAlertThreshold(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
                <span className="text-[11px] text-neutral-400">
                  Notify when combined volume and growth velocity score exceeds this value.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                >
                  Save Watchlist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
