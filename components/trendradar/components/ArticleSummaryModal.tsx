import React from 'react';
import { ExternalLink, X, Sparkles, Building, AlertCircle, ArrowUpRight } from 'lucide-react';
import { Article, AISummary } from '../types/index';

interface ArticleSummaryModalProps {
  article: Article | null;
  summary: AISummary | null;
  isLoading: boolean;
  onClose: () => void;
  onOpenContentStudio: (article: Article) => void;
}

export const ArticleSummaryModal: React.FC<ArticleSummaryModalProps> = ({
  article,
  summary,
  isLoading,
  onClose,
  onOpenContentStudio
}) => {
  if (!article) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              <span>{article.publisherName}</span>
              <span aria-hidden="true">·</span>
              <span>{new Date(article.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{article.country}</span>
              <span aria-hidden="true">·</span>
              <span>{article.industryName || 'Industry'}</span>
            </div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight leading-snug">
              {article.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="py-5 space-y-6">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
                Generating Gemini AI executive intelligence summary...
              </p>
              <p className="text-xs text-neutral-400">Extracting key points, entities, strategic significance & industry impact</p>
            </div>
          ) : summary ? (
            <>
              {/* Main Development */}
              <div className="p-4 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block mb-1">
                  Core Development
                </span>
                <p className="text-sm text-neutral-800 dark:text-neutral-200 font-medium leading-relaxed">
                  {summary.mainDevelopment}
                </p>
              </div>

              {/* Key Takeaways */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
                  Executive Key Points
                </h4>
                <ul className="space-y-2.5">
                  {summary.keyPoints.map((point, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 mt-2 shrink-0" />
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Strategic Value: Why It Matters & Industry Implications */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-800">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block mb-1">
                    Why It Matters
                  </span>
                  <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {summary.whyItMatters}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-800">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block mb-1">
                    Industry Implications
                  </span>
                  <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {summary.industryImplications}
                  </p>
                </div>
              </div>

              {/* Important Entities */}
              {summary.importantEntities && summary.importantEntities.length > 0 && (
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block mb-2">
                    Key Entities & Organizations
                  </span>
                  <div className="flex flex-wrap gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                    {summary.importantEntities.map((ent, i) => (
                      <span key={i} className="px-2.5 py-1 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700/50">
                        {ent}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-sm">
              Summary could not be generated. Please check your internet connection or Gemini API credentials.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-neutral-800">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            <span>Read full original article at {article.publisherName}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onOpenContentStudio(article);
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg transition-colors inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Draft Content in Studio</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
