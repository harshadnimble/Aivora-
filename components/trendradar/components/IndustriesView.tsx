import React, { useState } from 'react';
import {
  Layers,
  Sparkles,
  Check,
  Plus,
  ArrowRight,
  X,
  ExternalLink,
  Cpu,
  Code2,
  Briefcase,
  Rocket,
  TrendingUp,
  Megaphone,
  Palette,
  ShoppingBag,
  Car,
  Building2,
  Trophy,
  Film,
  Activity,
  GraduationCap,
  Gamepad2,
  ShieldCheck,
  Leaf,
  Atom,
  Compass,
  Landmark
} from 'lucide-react';
import { Industry, IndustryIntelligenceReport } from '../types/index';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Cpu,
  Code2,
  Briefcase,
  Rocket,
  TrendingUp,
  Megaphone,
  Palette,
  ShoppingBag,
  Car,
  Building2,
  Trophy,
  Film,
  Activity,
  GraduationCap,
  Gamepad2,
  ShieldCheck,
  Leaf,
  Atom,
  Compass,
  Landmark
};

interface IndustriesViewProps {
  industries: Industry[];
  followedIndustries: Set<string>;
  onToggleFollow: (industryId: string) => void;
  onFilterByIndustry: (industryId: string) => void;
}

export const IndustriesView: React.FC<IndustriesViewProps> = ({
  industries,
  followedIndustries,
  onToggleFollow,
  onFilterByIndustry
}) => {
  const [activeReport, setActiveReport] = useState<IndustryIntelligenceReport | null>(null);
  const [loadingIndustryId, setLoadingIndustryId] = useState<string | null>(null);

  const fetchIndustryReport = async (ind: Industry) => {
    setLoadingIndustryId(ind.id);
    try {
      const res = await fetch('/api/trendradar/ai/intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ industryId: ind.id, industryName: ind.name })
      });
      const data = await res.json();
      setActiveReport(data);
    } catch (err) {
      console.error('Failed to fetch industry report', err);
    } finally {
      setLoadingIndustryId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Industry Taxonomy & Deep Intelligence
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
          Customize your followed sectors to calibrate your personal briefing and trend discovery
        </p>
      </div>

      {/* 20 Industries Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {industries.map((ind) => {
          const Icon = ICON_MAP[ind.icon] || Layers;
          const isFollowed = followedIndustries.has(ind.id);
          const isLoading = loadingIndustryId === ind.id;

          return (
            <div
              key={ind.id}
              className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all flex flex-col justify-between shadow-2xs group"
            >
              <div>
                {/* Header: Icon, Follow Button */}
                <div className="flex items-center justify-between mb-3">
                  <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-700 dark:text-neutral-300 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-950/60 group-hover:text-indigo-600 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <button
                    onClick={() => onToggleFollow(ind.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1 ${
                      isFollowed
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                    }`}
                  >
                    {isFollowed ? (
                      <>
                        <Check className="w-3 h-3 text-indigo-600" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                </div>

                <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 mb-1">
                  {ind.name}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed mb-3">
                  {ind.description}
                </p>

                {/* Subcategories */}
                <div className="text-[11px] text-neutral-400 space-y-0.5">
                  <span className="font-semibold text-neutral-500 dark:text-neutral-400 block text-[10px] uppercase tracking-wider">
                    Core Subcategories:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {ind.subcategories.slice(0, 3).map((sub, i) => (
                      <span key={i} className="text-neutral-600 dark:text-neutral-400">
                        {sub}{i < 2 ? ' ·' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs">
                <button
                  onClick={() => onFilterByIndustry(ind.id)}
                  className="font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                >
                  <span className="font-mono tabular-nums font-semibold">{ind.articleCount || 0}</span> stories →
                </button>

                <button
                  onClick={() => fetchIndustryReport(ind)}
                  disabled={isLoading}
                  className="px-2 py-1 rounded text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 font-semibold transition-colors inline-flex items-center gap-1"
                >
                  <Sparkles className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>{isLoading ? 'Synthesizing...' : 'AI Report'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Industry Intelligence Modal */}
      {activeReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gemini Intelligence Synthesis · {activeReport.period}</span>
                </div>
                <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {activeReport.industryName}
                </h2>
              </div>
              <button
                onClick={() => setActiveReport(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block mb-1">
                  What Happened
                </span>
                <p className="text-neutral-800 dark:text-neutral-200 leading-relaxed">
                  {activeReport.whatHappened}
                </p>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block mb-1">
                  Why It Matters
                </span>
                <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed text-xs">
                  {activeReport.whyItMatters}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700/60">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block mb-2">
                    Who Is Affected
                  </span>
                  <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
                    {activeReport.whoIsAffected.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-neutral-400 mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700/60">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block mb-2">
                    What To Watch Next
                  </span>
                  <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
                    {activeReport.whatToWatchNext.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {activeReport.businessOpportunities && activeReport.businessOpportunities.length > 0 && (
                <div className="p-3.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block mb-1.5">
                    Possible Business & Content Opportunities
                  </span>
                  <ul className="space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                    {activeReport.businessOpportunities.map((opp, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                        <span>{opp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-neutral-100 dark:border-neutral-800">
              <button
                onClick={() => setActiveReport(null)}
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
