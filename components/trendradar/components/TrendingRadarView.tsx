import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  ArrowRight,
  ExternalLink,
  Flame,
  Layers,
  Sparkles
} from 'lucide-react';
import { TrendTopic, Industry, Geography, TimeWindow, Article } from '../types/index';

interface TrendingRadarViewProps {
  trendingTopics: TrendTopic[];
  industries: Industry[];
  selectedIndustry: string;
  onIndustryChange: (ind: string) => void;
  selectedGeography: Geography;
  onGeographyChange: (geo: Geography) => void;
  selectedTimeWindow: TimeWindow;
  onTimeWindowChange: (tw: TimeWindow) => void;
  onOpenTrendExplanation: (topic: TrendTopic) => void;
  onOpenArticleSummary: (article: Article) => void;
}

export const TrendingRadarView: React.FC<TrendingRadarViewProps> = ({
  trendingTopics,
  industries,
  selectedIndustry,
  onIndustryChange,
  selectedGeography,
  onGeographyChange,
  selectedTimeWindow,
  onTimeWindowChange,
  onOpenTrendExplanation,
  onOpenArticleSummary
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header and Methodology Note */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
              Explainable Trend Radar
            </h1>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/50">
              0-100 Engine
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Formula: 30% Volume + 30% Growth + 15% Freshness + 15% Diversity + 10% Search Interest
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={selectedGeography}
            onChange={(e) => onGeographyChange(e.target.value as Geography)}
            className="bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/60 rounded-lg px-2.5 py-1.5 text-neutral-800 dark:text-neutral-200 outline-none cursor-pointer"
          >
            <option value="all">Global & India</option>
            <option value="india">India Only</option>
            <option value="global">International Only</option>
          </select>

          <select
            value={selectedIndustry}
            onChange={(e) => onIndustryChange(e.target.value)}
            className="bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/60 rounded-lg px-2.5 py-1.5 text-neutral-800 dark:text-neutral-200 outline-none cursor-pointer"
          >
            <option value="all">All Industries</option>
            {industries.map((ind) => (
              <option key={ind.id} value={ind.id}>
                {ind.name}
              </option>
            ))}
          </select>

          <select
            value={selectedTimeWindow}
            onChange={(e) => onTimeWindowChange(e.target.value as TimeWindow)}
            className="bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/60 rounded-lg px-2.5 py-1.5 text-neutral-800 dark:text-neutral-200 outline-none cursor-pointer"
          >
            <option value="24h">Past 24 Hours</option>
            <option value="7d">Past 7 Days</option>
            <option value="30d">Past 30 Days</option>
          </select>
        </div>
      </div>

      {/* Topics Grid */}
      {trendingTopics.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-8">
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            No trending clusters currently detected for this filter combination.
          </p>
          <p className="text-xs text-neutral-500">
            Expand the time window or switch geography to view active momentum signals.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trendingTopics.map((topic) => (
            <div
              key={topic.id}
              className="p-5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col justify-between shadow-2xs group"
            >
              <div>
                {/* Unboxed Metadata */}
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                  <span>{topic.industryName}</span>
                  <span className="font-mono uppercase text-[10px] tracking-wider font-semibold">
                    {topic.geography}
                  </span>
                </div>

                {/* Topic Name & Score Header */}
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-snug">
                    {topic.name}
                  </h3>
                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-xl font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                      {topic.trendScore}
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">/ 100</span>
                  </div>
                </div>

                {/* Momentum & Velocity indicators */}
                <div className="flex items-center gap-3 text-xs mb-3">
                  <div className={`flex items-center gap-1 font-semibold ${
                    topic.momentum === 'rising' ? 'text-emerald-600 dark:text-emerald-400' :
                    topic.momentum === 'declining' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                  }`}>
                    {topic.momentum === 'rising' && <TrendingUp className="w-3.5 h-3.5" />}
                    {topic.momentum === 'declining' && <TrendingDown className="w-3.5 h-3.5" />}
                    {topic.momentum === 'stable' && <Minus className="w-3.5 h-3.5" />}
                    <span className="capitalize">{topic.momentum}</span>
                  </div>
                  <span className="text-neutral-300 dark:text-neutral-700">|</span>
                  <span className="text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
                    +{topic.growthRatePercent}% velocity
                  </span>
                  <span className="text-neutral-300 dark:text-neutral-700">|</span>
                  <span className="text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
                    {topic.publisherCount} newsrooms
                  </span>
                </div>

                {/* Natural Explainability Breakdown */}
                <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed bg-neutral-50 dark:bg-neutral-800/40 p-2.5 rounded-lg border border-neutral-100 dark:border-neutral-800">
                  {topic.explanation}
                </p>

                {/* Historical Sparkline */}
                <div className="mt-3 pt-2">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-neutral-400 block mb-1">
                    Score Trend
                  </span>
                  <div className="flex items-end gap-1.5 h-8">
                    {topic.scoreHistory.map((pt, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-indigo-200 dark:bg-indigo-900/60 rounded-t group-hover:bg-indigo-600 transition-colors"
                        style={{ height: `${Math.max(20, (pt.score / 100) * 100)}%` }}
                        title={`${pt.timestamp}: ${pt.score}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                <button
                  onClick={() => onOpenTrendExplanation(topic)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-1"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>Inspect Formula Breakdown</span>
                </button>

                <span className="text-xs font-mono text-neutral-400 tabular-nums">
                  {topic.articleCount} {topic.articleCount === 1 ? 'article' : 'articles'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
