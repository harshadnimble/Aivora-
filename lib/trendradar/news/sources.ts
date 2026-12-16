import { NewsSource } from '../../../components/trendradar/types/index';

export const INITIAL_NEWS_SOURCES: NewsSource[] = [
  // India Feeds
  {
    id: 'in-livemint-tech',
    name: 'Livemint Tech & Innovation (India)',
    providerType: 'rss',
    endpointUrl: 'https://www.livemint.com/rss/technology',
    country: 'india',
    language: 'en',
    defaultIndustry: 'tech_software',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'in-livemint-markets',
    name: 'Livemint Markets & Economy (India)',
    providerType: 'rss',
    endpointUrl: 'https://www.livemint.com/rss/markets',
    country: 'india',
    language: 'en',
    defaultIndustry: 'finance_markets',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'in-gnews-top',
    name: 'Google News India (Top Business & Tech)',
    providerType: 'rss',
    endpointUrl: 'https://news.google.com/rss/search?q=business+OR+technology+when:3d&hl=en-IN&gl=IN&ceid=IN:en',
    country: 'india',
    language: 'en',
    defaultIndustry: 'business_economy',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'in-gnews-ai-startups',
    name: 'Google News India (AI & Startups)',
    providerType: 'rss',
    endpointUrl: 'https://news.google.com/rss/search?q=startups+OR+AI+India+when:3d&hl=en-IN&gl=IN&ceid=IN:en',
    country: 'india',
    language: 'en',
    defaultIndustry: 'startups_vc',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },

  // Global Feeds
  {
    id: 'gl-techcrunch',
    name: 'TechCrunch (Global Tech & VC)',
    providerType: 'rss',
    endpointUrl: 'https://techcrunch.com/feed/',
    country: 'global',
    language: 'en',
    defaultIndustry: 'startups_vc',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'gl-theverge',
    name: 'The Verge (Technology & Media)',
    providerType: 'rss',
    endpointUrl: 'https://www.theverge.com/rss/index.xml',
    country: 'global',
    language: 'en',
    defaultIndustry: 'tech_software',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'gl-hackernews',
    name: 'Hacker News (Global Tech & Engineering)',
    providerType: 'rss',
    endpointUrl: 'https://hnrss.org/frontpage',
    country: 'global',
    language: 'en',
    defaultIndustry: 'tech_software',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'gl-arstechnica',
    name: 'Ars Technica (Science, Tech & Policy)',
    providerType: 'rss',
    endpointUrl: 'https://feeds.arstechnica.com/arstechnica/index',
    country: 'global',
    language: 'en',
    defaultIndustry: 'science_research',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'gl-electrek',
    name: 'Electrek (EVs & Clean Energy)',
    providerType: 'rss',
    endpointUrl: 'https://electrek.co/feed/',
    country: 'global',
    language: 'en',
    defaultIndustry: 'automotive_ev',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'gl-sciencedaily',
    name: 'ScienceDaily (Research & Deep Tech)',
    providerType: 'rss',
    endpointUrl: 'https://www.sciencedaily.com/rss/top/science.xml',
    country: 'global',
    language: 'en',
    defaultIndustry: 'science_research',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'gl-gnews-ai',
    name: 'Google News Global (Artificial Intelligence)',
    providerType: 'rss',
    endpointUrl: 'https://news.google.com/rss/search?q=Artificial+Intelligence+OR+LLM+when:3d&hl=en-US&gl=US&ceid=US:en',
    country: 'global',
    language: 'en',
    defaultIndustry: 'ai',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },
  {
    id: 'gl-gnews-cybersecurity',
    name: 'Google News Global (Cybersecurity)',
    providerType: 'rss',
    endpointUrl: 'https://news.google.com/rss/search?q=cybersecurity+OR+ransomware+when:3d&hl=en-US&gl=US&ceid=US:en',
    country: 'global',
    language: 'en',
    defaultIndustry: 'cybersecurity',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  },

  // API Providers (Dynamic API sources)
  {
    id: 'provider-newsdata',
    name: 'NewsData.io Ingestion Engine',
    providerType: 'newsdata',
    endpointUrl: 'https://newsdata.io/api/1/news',
    country: 'global',
    language: 'en',
    defaultIndustry: 'business_economy',
    enabled: Boolean(process.env.NEWSDATA_API_KEY),
    healthStatus: process.env.NEWSDATA_API_KEY ? 'healthy' : 'degraded',
    lastError: process.env.NEWSDATA_API_KEY ? undefined : 'NEWSDATA_API_KEY not configured in .env (falling back to live verified RSS feeds)',
    fetchCount: 0
  },
  {
    id: 'provider-gdelt',
    name: 'GDELT Global Knowledge Graph',
    providerType: 'gdelt',
    endpointUrl: 'https://api.gdeltproject.org/api/v2/doc/doc',
    country: 'global',
    language: 'en',
    defaultIndustry: 'business_economy',
    enabled: true,
    healthStatus: 'healthy',
    fetchCount: 0
  }
];
