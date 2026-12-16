import React from 'react';
import {
  Sparkles,
  ExternalLink,
  Bookmark,
  Filter,
  Clock,
  ArrowLeft,
  ArrowRight,
  Check,
  Search,
  PenTool
} from 'lucide-react';
import { Article, Industry, Geography, TimeWindow } from '../types/index';

interface LatestNewsViewProps {
  articles: Article[];
  totalArticles: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  industries: Industry[];
  selectedIndustry: string;
  onIndustryChange: (ind: string) => void;
  selectedGeography: Geography;
  onGeographyChange: (geo: Geography) => void;
  selectedTimeWindow: TimeWindow;
  onTimeWindowChange: (tw: TimeWindow) => void;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (article: Article) => void;
  onOpenArticleSummary: (article: Article) => void;
  onOpenContentStudio: (article: Article) => void;
  onResetFilters: () => void;
}

export const LatestNewsView: React.FC<LatestNewsViewProps> = ({
  articles,
  totalArticles,
  currentPage,
  totalPages,
  onPageChange,
  industries,
  selectedIndustry,
  onIndustryChange,
  selectedGeography,
  onGeographyChange,
  selectedTimeWindow,
  onTimeWindowChange,
  bookmarkedIds,
  onToggleBookmark,
  onOpenArticleSummary,
  onOpenContentStudio,
  onResetFilters
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Real-Time Newsfeed
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Chronological multi-source dispatches verified across India & global markets
          </p>
        </div>

        {/* Filter Selectors */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Industry Filter Dropdown */}
          <select
            value={selectedIndustry}
            onChange={(e) => onIndustryChange(e.target.value)}
            className="bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/60 rounded-lg px-2.5 py-1.5 text-neutral-800 dark:text-neutral-200 outline-none cursor-pointer"
          >
            <option value="all">All Industries (20)</option>
            {industries.map((ind) => (
              <option key={ind.id} value={ind.id}>
                {ind.name}
              </option>
            ))}
          </select>

          {/* Time Window Dropdown */}
          <select
            value={selectedTimeWindow}
            onChange={(e) => onTimeWindowChange(e.target.value as TimeWindow)}
            className="bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/60 rounded-lg px-2.5 py-1.5 text-neutral-800 dark:text-neutral-200 outline-none cursor-pointer"
          >
            <option value="24h">Past 24 Hours</option>
            <option value="7d">Past 7 Days</option>
            <option value="30d">Past 30 Days</option>
          </select>

          {(selectedIndustry !== 'all' || selectedGeography !== 'all') && (
            <button
              onClick={onResetFilters}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline px-2 py-1"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Articles Feed */}
      {articles.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-8">
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            No articles match the current filter criteria.
          </p>
          <p className="text-xs text-neutral-500">
            Try adjusting your industry category, expanding your time window, or clearing search keywords.
          </p>
          <button
            onClick={onResetFilters}
            className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {articles.map((art) => {
            const isSaved = bookmarkedIds.has(art.id);
            return (
              <article
                key={art.id}
                className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col justify-between shadow-2xs group"
              >
                <div>
                  {/* Unboxed Zero-Pill Metadata */}
                  <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 mb-2">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300">{art.publisherName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(art.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{art.country}</span>
                  </div>

                  <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {art.title}
                  </h3>

                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 line-clamp-3 leading-relaxed">
                    {art.description}
                  </p>

                  {/* Subcategory & Tags unboxed */}
                  <div className="mt-3 text-[11px] text-neutral-400 flex items-center gap-1.5 flex-wrap">
                    <span className="text-indigo-600 dark:text-indigo-400 font-medium">#{art.industryName}</span>
                    {art.subcategory && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{art.subcategory}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onOpenArticleSummary(art)}
                      className="px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-md transition-colors inline-flex items-center gap-1"
                      title="View AI executive intelligence summary"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Summary</span>
                    </button>
                    <button
                      onClick={() => onOpenContentStudio(art)}
                      className="px-2 py-1 text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
                      title="Create social post from this article"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onToggleBookmark(art)}
                      className={`p-1.5 rounded-md text-xs transition-colors ${
                        isSaved
                          ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                          : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                      aria-label="Bookmark article"
                      title={isSaved ? 'Saved to bookmarks' : 'Save article'}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    <a
                      href={art.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      title="Read on publisher site"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-neutral-200 dark:border-neutral-800 text-xs">
          <div className="text-neutral-500 dark:text-neutral-400 tabular-nums">
            Showing Page {currentPage} of {totalPages} ({totalArticles} total stories)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage <= 1}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <button
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors inline-flex items-center gap-1"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
