import React from 'react';
import {
  Sparkles,
  TrendingUp,
  Flame,
  ArrowRight,
  ExternalLink,
  Bookmark,
  Share2,
  Compass,
  Radio,
  Clock,
  Volume2,
  VolumeX,
  Check
} from 'lucide-react';
import { Article, DailyBriefing, TrendTopic, Industry } from '../types/index';

interface OverviewViewProps {
  briefing: DailyBriefing | null;
  articles: Article[];
  trendingTopics: TrendTopic[];
  industries: Industry[];
  bookmarkedIds: Set<string>;
  onToggleBookmark: (article: Article) => void;
  onOpenArticleSummary: (article: Article) => void;
  onOpenTrendExplanation: (topic: TrendTopic) => void;
  onOpenContentStudio: (article: Article) => void;
  onNavigateToTab: (tab: any) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  briefing,
  articles,
  trendingTopics,
  industries,
  bookmarkedIds,
  onToggleBookmark,
  onOpenArticleSummary,
  onOpenTrendExplanation,
  onOpenContentStudio,
  onNavigateToTab
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = React.useState(false);
  const breakingArticles = articles.filter(a => a.isBreaking);

  const toggleSpeechBriefing = () => {
    if (!briefing) return;
    if (isPlayingAudio) {
      window.speechSynthesis?.cancel();
      setIsPlayingAudio(false);
      return;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const textToSpeak = `${briefing.headline}. ${briefing.executiveSummary}. In India spotlight: ${briefing.indiaSpotlight.map(s => `${s.title}: ${s.takeaway}`).join('. ')}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
      setIsPlayingAudio(true);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 1. Daily AI Briefing Banner */}
      {briefing && (
        <section className="relative overflow-hidden rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/70 via-white to-neutral-50 dark:from-neutral-900 dark:via-neutral-900/90 dark:to-indigo-950/20 p-6 lg:p-7 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                <Sparkles className="w-4 h-4" />
                <span>Daily Intelligence Briefing · {briefing.date}</span>
              </div>
              <h1 className="text-xl lg:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 leading-snug">
                {briefing.headline}
              </h1>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed font-normal">
                {briefing.executiveSummary}
              </p>

              {/* India Spotlight & Global Outlook Pills */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {briefing.indiaSpotlight.slice(0, 1).map((spot, i) => (
                  <div key={i} className="p-3 rounded-lg bg-white/80 dark:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-700/60 text-xs">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block mb-0.5">
                      🇮🇳 India: {spot.title}
                    </span>
                    <span className="text-neutral-600 dark:text-neutral-400">{spot.takeaway}</span>
                  </div>
                ))}
                {briefing.globalOutlook.slice(0, 1).map((out, i) => (
                  <div key={i} className="p-3 rounded-lg bg-white/80 dark:bg-neutral-800/80 border border-neutral-200/80 dark:border-neutral-700/60 text-xs">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block mb-0.5">
                      🌐 {out.region}: Strategic Shift
                    </span>
                    <span className="text-neutral-600 dark:text-neutral-400">{out.insight}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Read / Audio Action Controls */}
            <div className="flex flex-row lg:flex-col items-center lg:items-end gap-3 shrink-0">
              <button
                onClick={toggleSpeechBriefing}
                className="px-3.5 py-2 rounded-lg bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 transition-colors inline-flex items-center gap-2 shadow-2xs whitespace-nowrap"
              >
                {isPlayingAudio ? (
                  <>
                    <VolumeX className="w-4 h-4 text-indigo-600 animate-pulse" />
                    <span>Stop Audio Brief</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-indigo-600" />
                    <span>Listen (TTS Briefing)</span>
                  </>
                )}
              </button>
              <button
                onClick={() => onNavigateToTab('ai_insights')}
                className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Ask AI Assistant</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 2. Key Metrics Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <span className="text-xs text-neutral-500 dark:text-neutral-400 block mb-1">Total Verified Stories</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {articles.length}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">Live verified feeds</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <span className="text-xs text-neutral-500 dark:text-neutral-400 block mb-1">Active Trend Clusters</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {trendingTopics.length}
          </div>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400">Explainable algorithm</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <span className="text-xs text-neutral-500 dark:text-neutral-400 block mb-1">Monitored Sectors</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {industries.length}
          </div>
          <span className="text-[11px] text-neutral-500">20 taxonomy classes</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <span className="text-xs text-neutral-500 dark:text-neutral-400 block mb-1">Feed Updates</span>
          <div className="text-2xl font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            On demand
          </div>
          <span className="text-[11px] text-neutral-500">Sync from Latest News or Settings</span>
        </div>
      </section>

      {/* 3. Breaking News Banner (if present) */}
      {breakingArticles.length > 0 && (
        <section className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/20">
          <div className="flex items-start gap-3">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-600 text-white shrink-0 mt-0.5">
              Breaking Alert
            </span>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {breakingArticles[0].title}
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-1">
                {breakingArticles[0].description}
              </p>
            </div>
            <button
              onClick={() => onOpenArticleSummary(breakingArticles[0])}
              className="text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline shrink-0 whitespace-nowrap"
            >
              Intelligence Brief →
            </button>
          </div>
        </section>
      )}

      {/* 4. Trending Now Momentum Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
              Trending Topics Radar
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Ranked by 30% Volume + 30% Growth + 15% Freshness + 15% Diversity
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab('trending')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            <span>View All Trends</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {trendingTopics.slice(0, 3).map((topic) => (
            <div
              key={topic.id}
              onClick={() => onOpenTrendExplanation(topic)}
              className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-indigo-400 dark:hover:border-indigo-600/70 transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                  <span>{topic.industryName}</span>
                  <span className="font-mono uppercase text-[10px] tracking-wider">{topic.geography}</span>
                </div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                  {topic.name}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                  {topic.explanation}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                    {topic.trendScore}
                  </span>
                  <span className="text-[11px] text-neutral-400">/ 100</span>
                  <span className={`text-[11px] font-semibold ${
                    topic.momentum === 'rising' ? 'text-emerald-600' : topic.momentum === 'declining' ? 'text-rose-600' : 'text-neutral-500'
                  }`}>
                    {topic.momentum === 'rising' ? '↗ Rising' : topic.momentum === 'declining' ? '↘ Declining' : '→ Stable'}
                  </span>
                </div>
                <span className="text-xs font-medium text-neutral-400 group-hover:text-indigo-600 transition-colors">
                  Details →
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Latest Headlines Stream */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
              Latest Industry Dispatches
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Sorted by publication timestamp across India and global publishers
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab('latest_news')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            <span>Browse Full Feed</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {articles.slice(0, 6).map((art) => {
            const isSaved = bookmarkedIds.has(art.id);
            return (
              <article
                key={art.id}
                className="p-5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Unboxed Zero-Pill Metadata */}
                  <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300">{art.publisherName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(art.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{art.country}</span>
                    <span aria-hidden="true">·</span>
                    <span>{art.industryName}</span>
                  </div>

                  <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-2">
                    {art.title}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 line-clamp-2 leading-relaxed">
                    {art.description}
                  </p>
                </div>

                {/* Card Actions */}
                <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenArticleSummary(art)}
                      className="px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-md transition-colors inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>AI Summary</span>
                    </button>
                    <button
                      onClick={() => onOpenContentStudio(art)}
                      className="px-2.5 py-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
                      title="Repurpose into LinkedIn, Instagram, video script"
                    >
                      Draft Content
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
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
                      title="Open original article"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
