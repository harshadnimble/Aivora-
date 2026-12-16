/**
 * TrendRadar AI — Shared Types & Domain Interfaces
 */

export type Geography = 'all' | 'india' | 'global' | 'us' | 'uk' | 'sg' | 'ae' | 'de' | 'jp';

export type TimeWindow = '24h' | '7d' | '30d';

export type Momentum = 'rising' | 'stable' | 'declining';

export interface Industry {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  subcategories: string[];
  articleCount?: number;
  trendingTopicCount?: number;
}

export interface ScoreComponents {
  articleVolumeScore: number;    // 30%
  growthRateScore: number;        // 30%
  freshnessScore: number;         // 15%
  publisherDiversityScore: number;// 15%
  searchInterestScore: number;    // 10% (renormalized if unavailable)
  weightsApplied: {
    articleVolume: number;
    growthRate: number;
    freshness: number;
    publisherDiversity: number;
    searchInterest: number;
  };
}

export interface TrendTopic {
  id: string;
  name: string;
  slug: string;
  industryId: string;
  industryName: string;
  geography: Geography;
  trendScore: number; // 0-100
  momentum: Momentum;
  articleCount: number;
  publisherCount: number;
  growthRatePercent: number;
  explanation: string;
  scoreComponents: ScoreComponents;
  firstSeenAt: string;
  lastUpdatedAt: string;
  scoreHistory: { timestamp: string; score: number }[];
  supportingArticles: Article[];
}

export interface Article {
  id: string;
  guid: string;
  title: string;
  description: string;
  url: string;
  canonicalUrl?: string;
  publisherName: string;
  publisherDomain: string;
  publishedAt: string;
  country: Geography | string;
  language: string;
  industryId: string;
  industryName?: string;
  subcategory?: string;
  topicTags: string[];
  imageUrl?: string;
  readTimeMins: number;
  isBreaking?: boolean;
  duplicateOfId?: string;
  summary?: AISummary;
}

export interface AISummary {
  keyPoints: string[];
  mainDevelopment: string;
  importantEntities: string[];
  whyItMatters: string;
  industryImplications: string;
  modelUsed?: string;
  generatedAt?: string;
}

export interface IndustryIntelligenceReport {
  industryId: string;
  industryName: string;
  generatedAt: string;
  period: string;
  whatHappened: string;
  whyItMatters: string;
  whoIsAffected: string[];
  whatToWatchNext: string[];
  businessOpportunities: string[];
  keyArticles: { title: string; publisher: string; url: string }[];
}

export interface DailyBriefing {
  id: string;
  date: string;
  headline: string;
  executiveSummary: string;
  topDevelopments: {
    title: string;
    industry: string;
    impact: string;
    sourceName: string;
    url: string;
  }[];
  indiaSpotlight: {
    title: string;
    takeaway: string;
    url: string;
  }[];
  globalOutlook: {
    region: string;
    insight: string;
  }[];
  generatedAt: string;
}

export interface NewsSource {
  id: string;
  name: string;
  providerType: 'rss' | 'newsdata' | 'gdelt' | 'press_release';
  endpointUrl: string;
  country: string;
  language: string;
  defaultIndustry: string;
  enabled: boolean;
  healthStatus: 'healthy' | 'degraded' | 'error';
  lastFetchAt?: string;
  lastError?: string;
  fetchCount: number;
}

export interface Bookmark {
  id: string;
  userId: string;
  articleId: string;
  article: Article;
  notes?: string;
  savedAt: string;
}

export interface Watchlist {
  id: string;
  userId: string;
  name: string;
  queryKeywords: string[];
  industryIds: string[];
  geography: string;
  alertThreshold: number;
  matchedArticlesCount?: number;
  createdAt: string;
}

export type ContentFormat =
  | 'linkedin_post'
  | 'linkedin_carousel'
  | 'instagram_caption'
  | 'instagram_carousel'
  | 'short_video_script'
  | 'blog_outline'
  | 'newsletter_summary';

export interface ContentStudioDraft {
  id: string;
  articleId: string;
  articleTitle: string;
  format: ContentFormat;
  tone: 'authoritative' | 'conversational' | 'analytical' | 'provocative' | 'concise';
  targetAudience: string;
  brandVoice?: string;
  content: string;
  carouselSlides?: { slideNumber: number; headline: string; body: string }[];
  sourceAttribution: string;
  createdAt: string;
}

export interface UserPreferences {
  geography: Geography;
  preferredRegions: Geography[];
  followedIndustries: string[];
  followedTopics: string[];
  preferredLanguages: string[];
  theme: 'dark' | 'light' | 'system';
  readingSpeedMins: number;
  onboardingCompleted: boolean;
}
