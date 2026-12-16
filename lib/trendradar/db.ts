import fs from 'fs';
import path from 'path';
import { Article, Bookmark, Geography, Industry, NewsSource, TimeWindow, TrendTopic, UserPreferences, Watchlist } from '../../components/trendradar/types/index';
import { fetchRssFeed, getVerifiedBaselineArticles } from './news/ingestion';
import { INITIAL_NEWS_SOURCES } from './news/sources';
import { INITIAL_INDUSTRIES } from './news/taxonomy';
import { computeTrendingTopics } from './news/trends';

const DATA_DIR = process.env.TRENDRADAR_DATA_DIR || path.resolve(process.cwd(), '.trendradar-data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

interface DatabaseState {
  articles: Article[];
  sources: NewsSource[];
  industries: Industry[];
  bookmarks: Bookmark[];
  watchlists: Watchlist[];
  userPreferences: Record<string, UserPreferences>;
  lastIngestAt?: string;
}

class TrendRadarDatabase {
  private state: DatabaseState;
  private isIngesting = false;

  constructor() {
    this.state = {
      articles: [],
      sources: [...INITIAL_NEWS_SOURCES],
      industries: [...INITIAL_INDUSTRIES],
      bookmarks: [],
      watchlists: [],
      userPreferences: {},
      lastIngestAt: undefined
    };

    this.loadFromFile();

    // Ensure baseline articles exist
    if (this.state.articles.length === 0) {
      this.state.articles = getVerifiedBaselineArticles();
      this.saveToFile();
    }

  }

  private loadFromFile() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed.articles && Array.isArray(parsed.articles)) {
          this.state = {
            ...this.state,
            ...parsed,
            industries: INITIAL_INDUSTRIES // Keep taxonomy pristine
          };
          console.log(`[Database] Loaded ${this.state.articles.length} articles from persistent storage.`);
        }
      }
    } catch (err: any) {
      console.warn('[Database] Failed to read disk store, using defaults:', err.message);
    }
  }

  private saveToFile() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err: any) {
      console.warn('[Database] Failed to save disk store:', err.message);
    }
  }

  // Sync active RSS & API feeds
  public async syncActiveFeeds(): Promise<{ fetched: number; errors: number }> {
    if (this.isIngesting) {
      return { fetched: 0, errors: 0 };
    }
    this.isIngesting = true;
    let newArticlesCount = 0;
    let errorsCount = 0;

    console.log('[Ingestion] Triggered feed synchronization...');

    for (const source of this.state.sources) {
      if (!source.enabled) continue;

      if (source.providerType === 'rss') {
        try {
          const fresh = await fetchRssFeed(source);
          source.lastFetchAt = new Date().toISOString();
          source.fetchCount += 1;
          source.healthStatus = 'healthy';
          source.lastError = undefined;

          // Merge and deduplicate
          for (const item of fresh) {
            const exists = this.state.articles.some(a =>
              a.canonicalUrl === item.canonicalUrl ||
              a.guid === item.guid ||
              a.title.toLowerCase() === item.title.toLowerCase()
            );
            if (!exists) {
              this.state.articles.unshift(item);
              newArticlesCount++;
            }
          }
        } catch (err: any) {
          errorsCount++;
          source.healthStatus = 'degraded';
          source.lastError = err.message;
        }
      }
    }

    // Keep articles bounded to most recent 250
    if (this.state.articles.length > 250) {
      this.state.articles = this.state.articles.slice(0, 250);
    }

    this.state.lastIngestAt = new Date().toISOString();
    this.saveToFile();
    this.isIngesting = false;
    console.log(`[Ingestion] Completed: ${newArticlesCount} new articles ingested, ${errorsCount} source errors.`);
    return { fetched: newArticlesCount, errors: errorsCount };
  }

  // Articles query with filtering, search, and pagination
  public getArticles(params?: {
    country?: Geography | string;
    industryId?: string;
    timeWindow?: TimeWindow;
    query?: string;
    page?: number;
    limit?: number;
  }): { articles: Article[]; total: number; page: number; totalPages: number } {
    let list = [...this.state.articles];

    if (params?.country && params.country !== 'all') {
      if (params.country === 'india') {
        list = list.filter(a => a.country === 'india');
      } else if (params.country === 'global') {
        list = list.filter(a => a.country !== 'india');
      } else {
        list = list.filter(a => a.country === params.country);
      }
    }

    if (params?.industryId && params.industryId !== 'all') {
      list = list.filter(a => a.industryId === params.industryId);
    }

    if (params?.timeWindow) {
      const now = Date.now();
      const hoursMap: Record<TimeWindow, number> = { '24h': 24, '7d': 168, '30d': 720 };
      const maxMs = hoursMap[params.timeWindow] * 3600 * 1000;
      list = list.filter(a => (now - new Date(a.publishedAt).getTime()) <= maxMs);
    }

    if (params?.query && params.query.trim()) {
      const q = params.query.toLowerCase().trim();
      list = list.filter(a =>
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.publisherName.toLowerCase().includes(q) ||
        a.topicTags.some(t => t.toLowerCase().includes(q))
      );
    }

    // Sort newest first
    list.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    const page = Math.max(1, params?.page || 1);
    const limit = Math.min(50, Math.max(1, params?.limit || 15));
    const total = list.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginated = list.slice((page - 1) * limit, page * limit);

    return {
      articles: paginated,
      total,
      page,
      totalPages
    };
  }

  public getArticleById(id: string): Article | undefined {
    return this.state.articles.find(a => a.id === id);
  }

  public getTrendingTopics(filter?: { geography?: Geography; industryId?: string; timeWindow?: TimeWindow }): TrendTopic[] {
    return computeTrendingTopics(this.state.articles, filter);
  }

  public getIndustries(): Industry[] {
    return this.state.industries.map(ind => {
      const count = this.state.articles.filter(a => a.industryId === ind.id).length;
      return {
        ...ind,
        articleCount: count,
        trendingTopicCount: Math.max(1, Math.ceil(count / 2))
      };
    });
  }

  public getSources(): NewsSource[] {
    return this.state.sources;
  }

  public toggleSource(id: string, enabled: boolean): NewsSource | undefined {
    const src = this.state.sources.find(s => s.id === id);
    if (src) {
      src.enabled = enabled;
      this.saveToFile();
    }
    return src;
  }

  public getBookmarks(userId = 'default-user'): Bookmark[] {
    return this.state.bookmarks.filter(b => b.userId === userId);
  }

  public addBookmark(userId = 'default-user', articleId: string, notes?: string): Bookmark | null {
    const article = this.getArticleById(articleId);
    if (!article) return null;

    const existing = this.state.bookmarks.find(b => b.userId === userId && b.articleId === articleId);
    if (existing) return existing;

    const bookmark: Bookmark = {
      id: `bm-${Date.now()}`,
      userId,
      articleId,
      article,
      notes,
      savedAt: new Date().toISOString()
    };
    this.state.bookmarks.unshift(bookmark);
    this.saveToFile();
    return bookmark;
  }

  public removeBookmark(userId = 'default-user', articleId: string): boolean {
    const initLen = this.state.bookmarks.length;
    this.state.bookmarks = this.state.bookmarks.filter(b => !(b.userId === userId && b.articleId === articleId));
    if (this.state.bookmarks.length !== initLen) {
      this.saveToFile();
      return true;
    }
    return false;
  }

  public getWatchlists(userId = 'default-user'): Watchlist[] {
    // Populate matched articles count dynamically
    return this.state.watchlists.filter(w => w.userId === userId).map(w => {
      const matched = this.state.articles.filter(a => {
        const text = `${a.title} ${a.description} ${a.topicTags.join(' ')}`.toLowerCase();
        return w.queryKeywords.some(k => text.includes(k.toLowerCase()));
      });
      return { ...w, matchedArticlesCount: matched.length };
    });
  }

  public createWatchlist(userId = 'default-user', data: { name: string; queryKeywords: string[]; industryIds?: string[]; alertThreshold?: number }): Watchlist {
    const watchlist: Watchlist = {
      id: `wl-${Date.now()}`,
      userId,
      name: data.name,
      queryKeywords: data.queryKeywords,
      industryIds: data.industryIds || [],
      geography: 'all',
      alertThreshold: data.alertThreshold || 75,
      createdAt: new Date().toISOString()
    };
    this.state.watchlists.push(watchlist);
    this.saveToFile();
    return watchlist;
  }

  public deleteWatchlist(userId = 'default-user', id: string): boolean {
    const initLen = this.state.watchlists.length;
    this.state.watchlists = this.state.watchlists.filter(w => !(w.userId === userId && w.id === id));
    if (this.state.watchlists.length !== initLen) {
      this.saveToFile();
      return true;
    }
    return false;
  }

  public getUserPreferences(userId = 'default-user'): UserPreferences {
    if (!this.state.userPreferences[userId]) {
      this.state.userPreferences[userId] = {
        geography: 'india',
        preferredRegions: ['india', 'global'],
        followedIndustries: ['ai', 'tech_software', 'business_economy', 'startups_vc', 'finance_markets'],
        followedTopics: ['Generative AI', 'Sovereign Compute', 'Nifty 50', 'Quick Commerce'],
        preferredLanguages: ['en'],
        theme: 'dark',
        readingSpeedMins: 3,
        onboardingCompleted: false
      };
      this.saveToFile();
    }
    return this.state.userPreferences[userId];
  }

  public updateUserPreferences(userId = 'default-user', patch: Partial<UserPreferences>): UserPreferences {
    const current = this.getUserPreferences(userId);
    const updated = { ...current, ...patch };
    this.state.userPreferences[userId] = updated;
    this.saveToFile();
    return updated;
  }

  public getStats() {
    return {
      totalArticles: this.state.articles.length,
      activeSources: this.state.sources.filter(s => s.enabled).length,
      totalSources: this.state.sources.length,
      lastIngestAt: this.state.lastIngestAt || 'System Initialized',
      industriesCount: this.state.industries.length,
      isSupabaseConnected: false
    };
  }
}

export const db = new TrendRadarDatabase();
