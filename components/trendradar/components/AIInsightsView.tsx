import React, { useState } from 'react';
import {
  Sparkles,
  Search,
  ExternalLink,
  Send,
  HelpCircle,
  Copy,
  Check,
  Compass
} from 'lucide-react';
import { Article } from '../types/index';

interface AIInsightsViewProps {
  onOpenArticleSummary: (article: Article) => void;
}

export const AIInsightsView: React.FC<AIInsightsViewProps> = ({ onOpenArticleSummary }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<{
    answer: string;
    citations: { title: string; url: string; publisher: string }[];
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const sampleQueries = [
    'What are the biggest AI developments today?',
    'What is trending in Indian startups this week?',
    'Which automotive companies announced major updates?',
    'What are the latest marketing and design trends?',
    'What changed in global business news over the last 24 hours?'
  ];

  const handleSearch = async (targetQuery?: string) => {
    const q = (targetQuery || query).trim();
    if (!q) return;
    if (targetQuery) setQuery(targetQuery);

    setLoading(true);
    setResponse(null);

    try {
      const res = await fetch('/api/trendradar/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });
      const data = await res.json();
      setResponse(data);
    } catch (err) {
      console.error('Failed to run AI search', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!response) return;
    navigator.clipboard.writeText(response.answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150">
      {/* Header */}
      <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800 text-center max-w-xl mx-auto">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center mb-3">
          <Sparkles className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Grounded AI Search & Trend Q&A
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
          Ask questions across our verified database of Indian and international business, tech, and policy reporting. Responses are strictly grounded in retrieved articles with source citations.
        </p>
      </div>

      {/* Query Input Box */}
      <div className="p-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xs space-y-3">
        <div className="relative flex items-center">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Ask anything... e.g. What is happening in Indian quick commerce?"
            className="w-full pl-4 pr-12 py-2.5 text-sm bg-transparent border-none outline-none text-neutral-900 dark:text-neutral-100 placeholder-neutral-400"
          />
          <button
            onClick={() => handleSearch()}
            disabled={loading || !query.trim()}
            className="absolute right-1.5 p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white transition-colors"
            aria-label="Send query"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Suggested Queries */}
        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-neutral-400 mr-1">Suggested:</span>
          {sampleQueries.map((sample, i) => (
            <button
              key={i}
              onClick={() => handleSearch(sample)}
              className="text-xs px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-3 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-8">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            Querying verified news index and synthesizing answer with Gemini...
          </p>
          <p className="text-xs text-neutral-400">Verifying publisher claims and compiling citations</p>
        </div>
      )}

      {/* Search Result */}
      {response && (
        <div className="p-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xs space-y-5 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Grounded Intelligence Answer
            </span>
            <button
              onClick={copyToClipboard}
              className="text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 inline-flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Answer Prose */}
          <div className="text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed whitespace-pre-line space-y-2">
            {response.answer}
          </div>

          {/* Citations & Source Links */}
          {response.citations && response.citations.length > 0 && (
            <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                Source Citations ({response.citations.length})
              </span>
              <div className="space-y-1.5">
                {response.citations.map((cite, i) => (
                  <a
                    key={i}
                    href={cite.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs text-neutral-700 dark:text-neutral-300 transition-colors group"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-mono text-neutral-400 shrink-0">[{i + 1}]</span>
                      <span className="font-medium truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                        {cite.title}
                      </span>
                      <span className="text-neutral-400 shrink-0">· {cite.publisher}</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-neutral-400 shrink-0 ml-2" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
