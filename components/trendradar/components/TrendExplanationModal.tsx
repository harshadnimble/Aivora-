import React from 'react';
import { X, TrendingUp, TrendingDown, Minus, Info, ExternalLink, ArrowRight } from 'lucide-react';
import { TrendTopic, Article } from '../types/index';

interface TrendExplanationModalProps {
  topic: TrendTopic | null;
  onClose: () => void;
  onSelectArticle: (article: Article) => void;
}

export const TrendExplanationModal: React.FC<TrendExplanationModalProps> = ({
  topic,
  onClose,
  onSelectArticle
}) => {
  if (!topic) return null;

  const { scoreComponents } = topic;
  const weights = scoreComponents.weightsApplied;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 mb-1">
              <span>{topic.industryName}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{topic.geography}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {new Date(topic.lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
                {topic.name}
              </h2>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700">
                <span>Score: {topic.trendScore}/100</span>
                {topic.momentum === 'rising' && <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                {topic.momentum === 'declining' && <TrendingDown className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                {topic.momentum === 'stable' && <Minus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Explainability Core */}
        <div className="py-5 space-y-6">
          {/* Natural Explanation */}
          <div className="p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block mb-1">
                  Why this topic is trending
                </span>
                <p className="text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed font-medium">
                  {topic.explanation}
                </p>
              </div>
            </div>
          </div>

          {/* Formula Component Breakdown */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Formula Weight Breakdown (0–100 Scale)
              </h4>
              <span className="text-xs text-neutral-400 font-mono">
                Trend Score = Σ(Weight × Normalized Component)
              </span>
            </div>

            <div className="space-y-3">
              {/* 1. Article Volume */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                    Article Volume ({Math.round(weights.articleVolume * 100)}% Weight)
                  </span>
                  <span className="font-mono tabular-nums text-neutral-900 dark:text-neutral-100 font-semibold">
                    {scoreComponents.articleVolumeScore} / 100 ({topic.articleCount} unique stories)
                  </span>
                </div>
                <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all"
                    style={{ width: `${scoreComponents.articleVolumeScore}%` }}
                  />
                </div>
              </div>

              {/* 2. Growth Rate */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                    Growth Rate ({Math.round(weights.growthRate * 100)}% Weight)
                  </span>
                  <span className="font-mono tabular-nums text-neutral-900 dark:text-neutral-100 font-semibold">
                    {scoreComponents.growthRateScore} / 100 (+{topic.growthRatePercent}% velocity)
                  </span>
                </div>
                <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${scoreComponents.growthRateScore}%` }}
                  />
                </div>
              </div>

              {/* 3. Freshness */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                    Publication Freshness ({Math.round(weights.freshness * 100)}% Weight)
                  </span>
                  <span className="font-mono tabular-nums text-neutral-900 dark:text-neutral-100 font-semibold">
                    {scoreComponents.freshnessScore} / 100 (Recency decay)
                  </span>
                </div>
                <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all"
                    style={{ width: `${scoreComponents.freshnessScore}%` }}
                  />
                </div>
              </div>

              {/* 4. Publisher Diversity */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                    Publisher Diversity ({Math.round(weights.publisherDiversity * 100)}% Weight)
                  </span>
                  <span className="font-mono tabular-nums text-neutral-900 dark:text-neutral-100 font-semibold">
                    {scoreComponents.publisherDiversityScore} / 100 ({topic.publisherCount} newsrooms)
                  </span>
                </div>
                <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan-600 rounded-full transition-all"
                    style={{ width: `${scoreComponents.publisherDiversityScore}%` }}
                  />
                </div>
              </div>

              {/* 5. Search Interest */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-neutral-700 dark:text-neutral-300 font-medium">
                    Search Interest ({Math.round(weights.searchInterest * 100)}% Weight)
                  </span>
                  <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {weights.searchInterest === 0 ? 'Renormalized into core editorial metrics' : `${scoreComponents.searchInterestScore} / 100`}
                  </span>
                </div>
                <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-500 rounded-full transition-all"
                    style={{ width: `${scoreComponents.searchInterestScore}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Historical Score Sparkline */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
              Score Velocity Trend (Past Hours)
            </h4>
            <div className="flex items-end gap-2 h-20 pt-4 px-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg border border-neutral-200/80 dark:border-neutral-800">
              {topic.scoreHistory.map((pt, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div
                    className="w-full bg-indigo-600/80 hover:bg-indigo-600 rounded-t transition-all"
                    style={{ height: `${Math.max(15, (pt.score / 100) * 100)}%` }}
                    title={`${pt.timestamp}: Score ${pt.score}`}
                  />
                  <span className="text-[10px] text-neutral-400 font-mono tabular-nums whitespace-nowrap">
                    {pt.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Supporting Verified Articles */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
              Supporting Verified Articles ({topic.supportingArticles.length})
            </h4>
            <div className="space-y-2.5">
              {topic.supportingArticles.map((art) => (
                <div
                  key={art.id}
                  onClick={() => {
                    onClose();
                    onSelectArticle(art);
                  }}
                  className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    <span>{art.publisherName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(art.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <h5 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2">
                    {art.title}
                  </h5>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-4 border-t border-neutral-100 dark:border-neutral-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
};
