import React, { useState } from 'react';
import {
  Bookmark,
  Trash2,
  ExternalLink,
  Sparkles,
  Download,
  Search,
  FileText
} from 'lucide-react';
import { Bookmark as BookmarkType, Article } from '../types/index';

interface SavedStoriesViewProps {
  bookmarks: BookmarkType[];
  onRemoveBookmark: (articleId: string) => void;
  onOpenArticleSummary: (article: Article) => void;
  onOpenContentStudio: (article: Article) => void;
}

export const SavedStoriesView: React.FC<SavedStoriesViewProps> = ({
  bookmarks,
  onRemoveBookmark,
  onOpenArticleSummary,
  onOpenContentStudio
}) => {
  const [filterQuery, setFilterQuery] = useState('');

  const filtered = bookmarks.filter(b => {
    const q = filterQuery.toLowerCase();
    return (
      b.article.title.toLowerCase().includes(q) ||
      b.article.publisherName.toLowerCase().includes(q) ||
      b.article.topicTags.some(t => t.toLowerCase().includes(q))
    );
  });

  const exportBookmarksMarkdown = () => {
    const lines = [
      `# TrendRadar AI — Saved Stories Export`,
      `Exported at: ${new Date().toISOString()}`,
      `Total stories: ${bookmarks.length}`,
      '',
      ...bookmarks.map((b, i) => {
        return `## ${i + 1}. [${b.article.title}](${b.article.url})\n- **Publisher**: ${b.article.publisherName} (${b.article.country})\n- **Date**: ${b.article.publishedAt}\n- **Industry**: ${b.article.industryName}\n- **Summary**: ${b.article.description}\n`;
      })
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trendradar-saved-stories-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Saved Stories & Bookmarks
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Archived intelligence dispatches and references saved to your account
          </p>
        </div>

        {bookmarks.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={exportBookmarksMarkdown}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition-colors inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Markdown</span>
            </button>
          </div>
        )}
      </div>

      {/* Search Filter */}
      {bookmarks.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter saved stories..."
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 outline-none"
          />
        </div>
      )}

      {/* Bookmarks List */}
      {bookmarks.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-8">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-400 mx-auto flex items-center justify-center">
            <Bookmark className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            No saved stories yet.
          </p>
          <p className="text-xs text-neutral-500">
            Click the bookmark icon on any news card in the Overview or Latest News feeds to save stories here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center text-xs text-neutral-500">
          No saved stories match "{filterQuery}".
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((bm) => (
            <div
              key={bm.id}
              className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300">{bm.article.publisherName}</span>
                  <span aria-hidden="true">·</span>
                  <span>Saved {new Date(bm.savedAt).toLocaleDateString()}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{bm.article.country}</span>
                  <span aria-hidden="true">·</span>
                  <span>{bm.article.industryName}</span>
                </div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  {bm.article.title}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-1 leading-relaxed">
                  {bm.article.description}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-neutral-100 dark:border-neutral-800">
                <button
                  onClick={() => onOpenArticleSummary(bm.article)}
                  className="px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-md transition-colors inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>AI Summary</span>
                </button>
                <button
                  onClick={() => onOpenContentStudio(bm.article)}
                  className="px-2.5 py-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
                >
                  Draft Content
                </button>
                <a
                  href={bm.article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
                  title="Open original article"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => onRemoveBookmark(bm.articleId)}
                  className="p-1.5 text-neutral-400 hover:text-rose-600 transition-colors"
                  title="Remove from saved stories"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
