import React, { useState } from 'react';
import {
  PenTool,
  Sparkles,
  Copy,
  Check,
  Share2,
  Linkedin,
  Instagram,
  Video,
  FileText,
  Mail,
  Sliders,
  ExternalLink
} from 'lucide-react';
import { Article, ContentFormat, ContentStudioDraft } from '../types/index';

interface ContentStudioViewProps {
  articles: Article[];
  preselectedArticle: Article | null;
}

export const ContentStudioView: React.FC<ContentStudioViewProps> = ({
  articles,
  preselectedArticle
}) => {
  const [selectedArticleId, setSelectedArticleId] = useState<string>(
    preselectedArticle?.id || (articles[0]?.id || '')
  );
  const [format, setFormat] = useState<ContentFormat>('linkedin_post');
  const [tone, setTone] = useState<'authoritative' | 'conversational' | 'analytical' | 'provocative' | 'concise'>('authoritative');
  const [targetAudience, setTargetAudience] = useState('Founders, Investors & Product Leaders');
  const [brandVoice, setBrandVoice] = useState('Sharp, high-signal, data-driven, non-hype');
  const [isGenerating, setIsGenerating] = useState(false);
  const [draft, setDraft] = useState<ContentStudioDraft | null>(null);
  const [copied, setCopied] = useState(false);

  // If preselectedArticle changes externally, update selection
  React.useEffect(() => {
    if (preselectedArticle) {
      setSelectedArticleId(preselectedArticle.id);
    }
  }, [preselectedArticle]);

  const currentArticle = articles.find(a => a.id === selectedArticleId) || articles[0];

  const handleGenerate = async () => {
    if (!currentArticle) return;
    setIsGenerating(true);

    try {
      const res = await fetch('/api/trendradar/ai/content-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleId: currentArticle.id,
          format,
          tone,
          targetAudience,
          brandVoice
        })
      });
      const data = await res.json();
      setDraft(data);
    } catch (err) {
      console.error('Failed to generate content', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (!draft) return;
    navigator.clipboard.writeText(`${draft.content}\n\n${draft.sourceAttribution}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatOptions: { id: ContentFormat; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'linkedin_post', label: 'LinkedIn Post', icon: Linkedin },
    { id: 'linkedin_carousel', label: 'Carousel Slides', icon: LayersIcon },
    { id: 'instagram_caption', label: 'Instagram Caption', icon: Instagram },
    { id: 'short_video_script', label: 'Reel / Short Script', icon: Video },
    { id: 'blog_outline', label: 'Blog Outline', icon: FileText },
    { id: 'newsletter_summary', label: 'Newsletter Digest', icon: Mail }
  ];

  function LayersIcon({ className }: { className?: string }) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Content Studio AI
          </h1>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-bold border border-indigo-200 dark:border-indigo-800">
            Multi-Platform Repurposing
          </span>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
          Turn verified breaking industry developments into LinkedIn commentary, carousel slides, video scripts, and newsletter digests with attribution
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column (5 cols) */}
        <div className="lg:col-span-5 p-5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4 shadow-2xs">
          {/* Article Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
              Source News Story
            </label>
            <select
              value={selectedArticleId}
              onChange={(e) => setSelectedArticleId(e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 outline-none"
            >
              {articles.map((art) => (
                <option key={art.id} value={art.id}>
                  [{art.publisherName}] {art.title.slice(0, 60)}...
                </option>
              ))}
            </select>
          </div>

          {currentArticle && (
            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-100 dark:border-neutral-800 text-xs">
              <span className="font-semibold text-neutral-800 dark:text-neutral-200 line-clamp-1">
                {currentArticle.title}
              </span>
              <p className="text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                {currentArticle.description}
              </p>
            </div>
          )}

          {/* Format Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
              Output Format
            </label>
            <div className="grid grid-cols-2 gap-2">
              {formatOptions.map((opt) => {
                const Icon = opt.icon;
                const isSelected = format === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setFormat(opt.id)}
                    className={`p-2.5 rounded-lg text-xs font-medium border flex items-center gap-2 transition-colors text-left ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold shadow-2xs'
                        : 'border-neutral-200 dark:border-neutral-700/60 bg-white dark:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tone Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
              Editorial Tone
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(['authoritative', 'conversational', 'analytical', 'provocative', 'concise'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`px-2.5 py-1 text-xs rounded-md capitalize transition-colors ${
                    tone === t
                      ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-semibold'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Audience */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">
              Target Audience
            </label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g. Founders, Marketers, Venture Investors"
              className="w-full text-xs p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 outline-none"
            />
          </div>

          {/* Generate CTA */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !currentArticle}
            className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-2 shadow-2xs"
          >
            <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Synthesizing with Gemini...' : 'Generate Platform Draft'}</span>
          </button>
        </div>

        {/* Output Column (7 cols) */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xs min-h-[460px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800 mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Generated Draft Output
              </span>
              {draft && (
                <button
                  onClick={copyToClipboard}
                  className="px-2.5 py-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors inline-flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied to Clipboard' : 'Copy Text'}</span>
                </button>
              )}
            </div>

            {isGenerating ? (
              <div className="py-24 text-center space-y-3">
                <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  Crafting high-engagement copy with Gemini AI...
                </p>
                <p className="text-xs text-neutral-400">Optimizing hook, rhythm, formatting, and industry context</p>
              </div>
            ) : draft ? (
              <div className="space-y-4">
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                  <span className="capitalize font-semibold text-neutral-800 dark:text-neutral-200">{draft.format.replace('_', ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{draft.tone} tone</span>
                  <span aria-hidden="true">·</span>
                  <span>Target: {draft.targetAudience}</span>
                </div>

                <div className="p-4 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700/60 text-xs text-neutral-900 dark:text-neutral-100 leading-relaxed font-sans whitespace-pre-wrap select-text">
                  {draft.content}
                </div>
              </div>
            ) : (
              <div className="py-24 text-center space-y-2">
                <PenTool className="w-8 h-8 text-neutral-300 dark:text-neutral-700 mx-auto" />
                <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                  Ready to craft authoritative industry copy
                </p>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                  Pick any news article on the left, choose your desired channel format, and click Generate to produce publication-ready content.
                </p>
              </div>
            )}
          </div>

          {draft && (
            <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
              <span className="truncate">{draft.sourceAttribution}</span>
              <span className="text-emerald-600 dark:text-emerald-400 shrink-0 font-medium ml-2">Attribution Preserved</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
