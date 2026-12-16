/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sidebar, NavTab } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { OverviewView } from './components/OverviewView';
import { LatestNewsView } from './components/LatestNewsView';
import { TrendingRadarView } from './components/TrendingRadarView';
import { IndustriesView } from './components/IndustriesView';
import { AIInsightsView } from './components/AIInsightsView';
import { SavedStoriesView } from './components/SavedStoriesView';
import { WatchlistsView } from './components/WatchlistsView';
import { ContentStudioView } from './components/ContentStudioView';
import { SourcesSettingsView } from './components/SourcesSettingsView';
import { ArticleSummaryModal } from './components/ArticleSummaryModal';
import { TrendExplanationModal } from './components/TrendExplanationModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import {
  Article,
  AISummary,
  DailyBriefing,
  Geography,
  Industry,
  NewsSource,
  TimeWindow,
  TrendTopic,
  Bookmark,
  Watchlist,
  UserPreferences
} from './types/index';

export default function App() {
  // Navigation & Theme
  const [currentTab, setCurrentTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGeography, setSelectedGeography] = useState<Geography>('india');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');
  const [selectedTimeWindow, setSelectedTimeWindow] = useState<TimeWindow>('24h');
  const [currentPage, setCurrentPage] = useState(1);

  // Data States
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [trendingTopics, setTrendingTopics] = useState<TrendTopic[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [followedIndustries, setFollowedIndustries] = useState<Set<string>>(new Set(['ai', 'tech_software', 'business_economy', 'startups_vc', 'finance_markets']));
  const [briefing, setBriefing] = useState<DailyBriefing | null>(null);
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [userPreferences, setUserPreferences] = useState<UserPreferences | null>(null);
  const [showOnboardingWizard, setShowOnboardingWizard] = useState(false);

  // Modals & Cross-component Handlers
  const [summaryModalArticle, setSummaryModalArticle] = useState<Article | null>(null);
  const [summaryModalData, setSummaryModalData] = useState<AISummary | null>(null);
  const [summaryModalLoading, setSummaryModalLoading] = useState(false);

  const [explanationTopic, setExplanationTopic] = useState<TrendTopic | null>(null);
  const [studioArticle, setStudioArticle] = useState<Article | null>(null);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // 1. Fetch initial industries & profile
  useEffect(() => {
    fetch('/api/trendradar/industries')
      .then(res => res.json())
      .then(data => {
        if (data.industries) setIndustries(data.industries);
      })
      .catch(console.error);

    fetch('/api/trendradar/sources')
      .then(res => res.json())
      .then(data => {
        if (data.sources) setSources(data.sources);
      })
      .catch(console.error);

    fetch('/api/trendradar/bookmarks')
      .then(res => res.json())
      .then(data => {
        if (data.bookmarks) setBookmarks(data.bookmarks);
      })
      .catch(console.error);

    fetch('/api/trendradar/watchlists')
      .then(res => res.json())
      .then(data => {
        if (data.watchlists) setWatchlists(data.watchlists);
      })
      .catch(console.error);

    fetch('/api/trendradar/stats')
      .then(res => res.json())
      .then(setStats)
      .catch(console.error);

    fetch('/api/trendradar/user/profile')
      .then(res => res.json())
      .then(prefs => {
        setUserPreferences(prefs);
        if (prefs.geography) setSelectedGeography(prefs.geography);
        if (prefs.followedIndustries && prefs.followedIndustries.length > 0) {
          setFollowedIndustries(new Set(prefs.followedIndustries));
        }
        if (!prefs.onboardingCompleted) {
          setShowOnboardingWizard(true);
        }
      })
      .catch(console.error);
  }, []);

  // 2. Fetch Briefing
  useEffect(() => {
    fetch(`/api/trendradar/briefing?geography=${selectedGeography}`)
      .then(res => res.json())
      .then(setBriefing)
      .catch(console.error);
  }, [selectedGeography]);

  // 3. Fetch Articles when filters or pagination change
  useEffect(() => {
    const params = new URLSearchParams({
      country: selectedGeography,
      industryId: selectedIndustry,
      timeWindow: selectedTimeWindow,
      page: currentPage.toString(),
      limit: '15'
    });
    if (searchQuery.trim()) {
      params.set('query', searchQuery.trim());
    }

    fetch(`/api/trendradar/news?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        setArticles(data.articles || []);
        setTotalArticles(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .catch(console.error);
  }, [selectedGeography, selectedIndustry, selectedTimeWindow, searchQuery, currentPage]);

  // 4. Fetch Trending Topics
  useEffect(() => {
    const params = new URLSearchParams({
      geography: selectedGeography,
      industryId: selectedIndustry,
      timeWindow: selectedTimeWindow
    });

    fetch(`/api/trendradar/trends?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (data.trends) setTrendingTopics(data.trends);
      })
      .catch(console.error);
  }, [selectedGeography, selectedIndustry, selectedTimeWindow]);

  // Handle Manual Feed Sync
  const handleSyncFeeds = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/trendradar/sources/sync', { method: 'POST' });
      const result = await res.json();
      showToast(`Ingestion complete: ${result.fetched || 0} fresh articles processed`);
      // Refresh articles and trends
      setCurrentPage(1);
      const newsRes = await fetch(`/api/trendradar/news?country=${selectedGeography}&industryId=${selectedIndustry}&timeWindow=${selectedTimeWindow}`);
      const newsData = await newsRes.json();
      setArticles(newsData.articles || []);
      setTotalArticles(newsData.total || 0);

      const trendRes = await fetch(`/api/trendradar/trends?geography=${selectedGeography}&industryId=${selectedIndustry}&timeWindow=${selectedTimeWindow}`);
      const trendData = await trendRes.json();
      setTrendingTopics(trendData.trends || []);

      const statsRes = await fetch('/api/trendradar/stats');
      setStats(await statsRes.json());
    } catch (err: any) {
      showToast(`Sync failed: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle Bookmark Toggle
  const handleToggleBookmark = async (article: Article) => {
    const isSaved = bookmarks.some(b => b.articleId === article.id);
    if (isSaved) {
      await fetch(`/api/trendradar/bookmarks/${article.id}`, { method: 'DELETE' });
      setBookmarks(prev => prev.filter(b => b.articleId !== article.id));
      showToast('Article removed from saved stories');
    } else {
      const res = await fetch('/api/trendradar/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId: article.id })
      });
      const newBm = await res.json();
      setBookmarks(prev => [newBm, ...prev]);
      showToast('Story saved to bookmarks');
    }
  };

  // Handle Article Summary Modal
  const handleOpenArticleSummary = async (article: Article) => {
    setSummaryModalArticle(article);
    setSummaryModalData(null);
    setSummaryModalLoading(true);

    try {
      const res = await fetch(`/api/trendradar/news/${article.id}/summarize`, { method: 'POST' });
      const summary = await res.json();
      setSummaryModalData(summary);
    } catch (err) {
      console.error('Failed to generate summary', err);
    } finally {
      setSummaryModalLoading(false);
    }
  };

  // Handle Toggle Follow Industry
  const handleToggleFollow = (industryId: string) => {
    setFollowedIndustries(prev => {
      const next = new Set(prev);
      if (next.has(industryId)) {
        next.delete(industryId);
        showToast('Industry unfollowed');
      } else {
        next.add(industryId);
        showToast('Industry followed');
      }
      return next;
    });
  };

  // Handle Complete Onboarding
  const handleCompleteOnboarding = async (updatedPrefs: UserPreferences) => {
    try {
      const res = await fetch('/api/trendradar/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPrefs)
      });
      const saved = await res.json();
      setUserPreferences(saved);
      setSelectedGeography(saved.geography);
      setFollowedIndustries(new Set(saved.followedIndustries));
      setShowOnboardingWizard(false);
      showToast('Personalized radar active! Followed sectors & geography calibrated.');

      // Refresh daily briefing with new preferences
      fetch(`/api/trendradar/briefing?geography=${saved.geography}`)
        .then(r => r.json())
        .then(setBriefing)
        .catch(console.error);
    } catch (err: any) {
      showToast(`Failed to save preferences: ${err.message}`);
    }
  };

  // Handle Skip Onboarding
  const handleSkipOnboarding = async () => {
    try {
      const res = await fetch('/api/trendradar/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onboardingCompleted: true })
      });
      const saved = await res.json();
      setUserPreferences(saved);
      setShowOnboardingWizard(false);
      showToast('Preferences saved with defaults. You can re-access the wizard anytime in Settings.');
    } catch {
      setShowOnboardingWizard(false);
    }
  };

  // Handle Toggle Source Enable
  const handleToggleSource = async (id: string, enabled: boolean) => {
    try {
      const res = await fetch(`/api/trendradar/sources/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled })
      });
      const updated = await res.json();
      setSources(prev => prev.map(s => s.id === id ? updated : s));
      showToast(`Source ${enabled ? 'enabled' : 'disabled'}`);
    } catch (err: any) {
      showToast(`Failed: ${err.message}`);
    }
  };

  // Handle Create Watchlist
  const handleCreateWatchlist = async (data: { name: string; queryKeywords: string[]; alertThreshold: number }) => {
    try {
      const res = await fetch('/api/trendradar/watchlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const newWl = await res.json();
      setWatchlists(prev => [newWl, ...prev]);
      showToast('Watchlist created successfully');
    } catch (err: any) {
      showToast(`Failed: ${err.message}`);
    }
  };

  // Handle Delete Watchlist
  const handleDeleteWatchlist = async (id: string) => {
    try {
      await fetch(`/api/trendradar/watchlists/${id}`, { method: 'DELETE' });
      setWatchlists(prev => prev.filter(w => w.id !== id));
      showToast('Watchlist deleted');
    } catch (err: any) {
      showToast(`Failed: ${err.message}`);
    }
  };

  const handleOpenContentStudio = (article: Article) => {
    setStudioArticle(article);
    setCurrentTab('content_studio');
  };

  const handleResetFilters = () => {
    setSelectedGeography('all');
    setSelectedIndustry('all');
    setSelectedTimeWindow('24h');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const bookmarkedIds = new Set(bookmarks.map(b => b.articleId));

  return (
    <div className={`trendradar-app min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col font-sans transition-colors duration-200 ${theme === 'dark' ? 'dark' : ''}`}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold shadow-xl animate-in slide-in-from-bottom-2 duration-150">
          {toastMessage}
        </div>
      )}

      {/* Responsive Left Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        savedCount={bookmarks.length}
        activeTrendsCount={trendingTopics.length}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area (Offset by 256px on lg screens) */}
      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        {/* Sticky Top Navigation */}
        <TopNav
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            setCurrentPage(1);
          }}
          selectedGeography={selectedGeography}
          onGeographyChange={(geo) => {
            setSelectedGeography(geo);
            setCurrentPage(1);
          }}
          selectedIndustry={selectedIndustry}
          onIndustryChange={(ind) => {
            setSelectedIndustry(ind);
            setCurrentPage(1);
          }}
          selectedTimeWindow={selectedTimeWindow}
          onTimeWindowChange={(tw) => {
            setSelectedTimeWindow(tw);
            setCurrentPage(1);
          }}
          industries={industries}
          theme={theme}
          onToggleTheme={toggleTheme}
          isSyncing={isSyncing}
          onSyncFeeds={handleSyncFeeds}
          onToggleMobileMenu={() => setMobileMenuOpen(prev => !prev)}
          onRelaunchOnboarding={() => setShowOnboardingWizard(true)}
        />

        {/* View Content Port */}
        <main className="flex-1 p-4 lg:p-7 max-w-7xl w-full mx-auto">
          {currentTab === 'overview' && (
            <OverviewView
              briefing={briefing}
              articles={articles}
              trendingTopics={trendingTopics}
              industries={industries}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
              onOpenArticleSummary={handleOpenArticleSummary}
              onOpenTrendExplanation={setExplanationTopic}
              onOpenContentStudio={handleOpenContentStudio}
              onNavigateToTab={setCurrentTab}
            />
          )}

          {currentTab === 'latest_news' && (
            <LatestNewsView
              articles={articles}
              totalArticles={totalArticles}
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              industries={industries}
              selectedIndustry={selectedIndustry}
              onIndustryChange={setSelectedIndustry}
              selectedGeography={selectedGeography}
              onGeographyChange={setSelectedGeography}
              selectedTimeWindow={selectedTimeWindow}
              onTimeWindowChange={setSelectedTimeWindow}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
              onOpenArticleSummary={handleOpenArticleSummary}
              onOpenContentStudio={handleOpenContentStudio}
              onResetFilters={handleResetFilters}
            />
          )}

          {currentTab === 'trending' && (
            <TrendingRadarView
              trendingTopics={trendingTopics}
              industries={industries}
              selectedIndustry={selectedIndustry}
              onIndustryChange={setSelectedIndustry}
              selectedGeography={selectedGeography}
              onGeographyChange={setSelectedGeography}
              selectedTimeWindow={selectedTimeWindow}
              onTimeWindowChange={setSelectedTimeWindow}
              onOpenTrendExplanation={setExplanationTopic}
              onOpenArticleSummary={handleOpenArticleSummary}
            />
          )}

          {currentTab === 'industries' && (
            <IndustriesView
              industries={industries}
              followedIndustries={followedIndustries}
              onToggleFollow={handleToggleFollow}
              onFilterByIndustry={(indId) => {
                setSelectedIndustry(indId);
                setCurrentTab('latest_news');
              }}
            />
          )}

          {currentTab === 'ai_insights' && (
            <AIInsightsView
              onOpenArticleSummary={handleOpenArticleSummary}
            />
          )}

          {currentTab === 'saved' && (
            <SavedStoriesView
              bookmarks={bookmarks}
              onRemoveBookmark={(artId) => {
                const art = articles.find(a => a.id === artId);
                if (art) handleToggleBookmark(art);
                else {
                  fetch(`/api/trendradar/bookmarks/${artId}`, { method: 'DELETE' });
                  setBookmarks(prev => prev.filter(b => b.articleId !== artId));
                }
              }}
              onOpenArticleSummary={handleOpenArticleSummary}
              onOpenContentStudio={handleOpenContentStudio}
            />
          )}

          {currentTab === 'watchlists' && (
            <WatchlistsView
              watchlists={watchlists}
              onCreateWatchlist={handleCreateWatchlist}
              onDeleteWatchlist={handleDeleteWatchlist}
              onOpenArticleSummary={handleOpenArticleSummary}
            />
          )}

          {currentTab === 'content_studio' && (
            <ContentStudioView
              articles={articles}
              preselectedArticle={studioArticle}
            />
          )}

          {currentTab === 'sources_settings' && (
            <SourcesSettingsView
              sources={sources}
              onToggleSource={handleToggleSource}
              isSyncing={isSyncing}
              onSyncFeeds={handleSyncFeeds}
              stats={stats}
              userPreferences={userPreferences}
              onRelaunchOnboarding={() => setShowOnboardingWizard(true)}
            />
          )}
        </main>
      </div>

      {/* Global Modals */}
      {showOnboardingWizard && userPreferences && (
        <OnboardingWizard
          industries={industries}
          initialPreferences={userPreferences}
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
        />
      )}

      <ArticleSummaryModal
        article={summaryModalArticle}
        summary={summaryModalData}
        isLoading={summaryModalLoading}
        onClose={() => setSummaryModalArticle(null)}
        onOpenContentStudio={handleOpenContentStudio}
      />

      <TrendExplanationModal
        topic={explanationTopic}
        onClose={() => setExplanationTopic(null)}
        onSelectArticle={handleOpenArticleSummary}
      />
    </div>
  );
}
