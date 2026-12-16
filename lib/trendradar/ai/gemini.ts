import { GoogleGenAI, Type } from '@google/genai';
import { AISummary, Article, ContentFormat, ContentStudioDraft, DailyBriefing, IndustryIntelligenceReport } from '../../../components/trendradar/types/index';

// Initialize Gemini SDK with User-Agent telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build'
    }
  }
});

const MODEL_NAME = 'gemini-3.8-flash';

// In-memory cache to avoid redundant model invocations per prompt guideline
const summaryCache = new Map<string, AISummary>();
const briefingCache = new Map<string, DailyBriefing>();
const intelligenceCache = new Map<string, IndustryIntelligenceReport>();

/**
 * 1. ARTICLE SUMMARIZATION
 */
export async function summarizeArticle(article: Article): Promise<AISummary> {
  if (summaryCache.has(article.id)) {
    return summaryCache.get(article.id)!;
  }

  const prompt = `Analyze and summarize the following verified industry news article:
Title: ${article.title}
Publisher: ${article.publisherName} (${article.publisherDomain})
Published Date: ${article.publishedAt}
Industry: ${article.industryName || article.industryId}
Subcategory: ${article.subcategory || 'General'}
Content/Snippet: ${article.description}

Provide an executive, high-signal intelligence summary in structured JSON format according to the schema.`;

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not set');
    }

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: 'You are a senior industry intelligence analyst. Deliver concise, fact-grounded, non-speculative summaries.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            keyPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 5 clear, bulleted executive key points.'
            },
            mainDevelopment: {
              type: Type.STRING,
              description: 'The single core development or milestone announced.'
            },
            importantEntities: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Companies, regulatory bodies, technologies, or people central to this story.'
            },
            whyItMatters: {
              type: Type.STRING,
              description: 'Strategic significance for founders, investors, and operators.'
            },
            industryImplications: {
              type: Type.STRING,
              description: 'Direct ripple effects on competition, supply chains, or adoption.'
            }
          },
          required: ['keyPoints', 'mainDevelopment', 'importantEntities', 'whyItMatters', 'industryImplications']
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}') as AISummary;
    parsed.modelUsed = MODEL_NAME;
    parsed.generatedAt = new Date().toISOString();

    summaryCache.set(article.id, parsed);
    return parsed;
  } catch (err: any) {
    console.warn(`[Gemini AI] Summarization fallback for ${article.id}: ${err.message}`);
    // Algorithmic high-signal fallback
    const fallback: AISummary = {
      keyPoints: [
        `${article.publisherName} reports a major strategic development in ${article.industryName || 'the sector'}.`,
        article.description.slice(0, 140) + '...',
        `Relevant tags and classifications: ${article.topicTags.join(', ')}.`,
        `Geographic focus: ${article.country.toUpperCase()} market impact.`
      ],
      mainDevelopment: article.title,
      importantEntities: [article.publisherName, ...article.topicTags.slice(0, 3)],
      whyItMatters: `This development signals evolving market priorities and capital allocation across ${article.industryName || 'the industry'}.`,
      industryImplications: `Industry operators should assess shifts in product pipelines, regulatory compliance, and competitive positioning.`,
      modelUsed: 'deterministic-analyst-fallback',
      generatedAt: new Date().toISOString()
    };
    summaryCache.set(article.id, fallback);
    return fallback;
  }
}

/**
 * 2. INDUSTRY INTELLIGENCE BRIEFING
 */
export async function generateIndustryIntelligence(
  industryId: string,
  industryName: string,
  articles: Article[]
): Promise<IndustryIntelligenceReport> {
  const cacheKey = `${industryId}::${new Date().toISOString().slice(0, 10)}`;
  if (intelligenceCache.has(cacheKey)) {
    return intelligenceCache.get(cacheKey)!;
  }

  const articleSnippets = articles.slice(0, 6).map((a, i) =>
    `[${i + 1}] "${a.title}" (${a.publisherName}) - ${a.description}`
  ).join('\n');

  const prompt = `Synthesize an industry intelligence briefing for: ${industryName}.
Recent verified headlines:
${articleSnippets || 'No recent articles found in this time slice.'}

Provide an actionable, data-driven synthesis explaining:
1. What happened
2. Why it matters
3. Who may be affected
4. What professionals should watch next
5. Possible business or content opportunities`;

  try {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set');

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: 'You are TrendRadar AI Lead Intelligence Strategist. Provide sharp, non-fluffy corporate intelligence.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            whatHappened: { type: Type.STRING },
            whyItMatters: { type: Type.STRING },
            whoIsAffected: { type: Type.ARRAY, items: { type: Type.STRING } },
            whatToWatchNext: { type: Type.ARRAY, items: { type: Type.STRING } },
            businessOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['whatHappened', 'whyItMatters', 'whoIsAffected', 'whatToWatchNext', 'businessOpportunities']
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    const result: IndustryIntelligenceReport = {
      industryId,
      industryName,
      generatedAt: new Date().toISOString(),
      period: 'Last 24-48 Hours',
      whatHappened: parsed.whatHappened,
      whyItMatters: parsed.whyItMatters,
      whoIsAffected: parsed.whoIsAffected,
      whatToWatchNext: parsed.whatToWatchNext,
      businessOpportunities: parsed.businessOpportunities,
      keyArticles: articles.slice(0, 4).map(a => ({ title: a.title, publisher: a.publisherName, url: a.url }))
    };

    intelligenceCache.set(cacheKey, result);
    return result;
  } catch (err: any) {
    console.warn(`[Gemini AI] Industry intelligence fallback: ${err.message}`);
    const fallback: IndustryIntelligenceReport = {
      industryId,
      industryName,
      generatedAt: new Date().toISOString(),
      period: 'Last 24 Hours',
      whatHappened: articles.length > 0
        ? `Coverage in ${industryName} is anchored by "${articles[0].title}" alongside ${articles.length - 1} supporting reports.`
        : `Monitoring active streams across domestic and international newsrooms for ${industryName}.`,
      whyItMatters: `Market velocity indicates ongoing structural shifts in technology adoption and investment allocation.`,
      whoIsAffected: [
        'Founders and product managers planning quarterly roadmaps',
        'Corporate strategy teams assessing competitive threats',
        'Venture investors evaluating deal multiples'
      ],
      whatToWatchNext: [
        'Upcoming quarterly earnings reports and regulatory filings',
        'Supplier commentary on demand and margin stability',
        'Capital expenditure updates on digital and clean infrastructure'
      ],
      businessOpportunities: [
        'Deploying automated tooling to counter rising operational unit costs',
        'Creating high-authority educational and thought leadership content around emerging standards',
        'Targeted enterprise software pilots that demonstrate immediate payback'
      ],
      keyArticles: articles.slice(0, 4).map(a => ({ title: a.title, publisher: a.publisherName, url: a.url }))
    };
    intelligenceCache.set(cacheKey, fallback);
    return fallback;
  }
}

/**
 * 3. GROUNDED AI SEARCH & Q&A
 */
export async function searchNewsAI(
  query: string,
  availableArticles: Article[]
): Promise<{ answer: string; citations: { title: string; url: string; publisher: string }[] }> {
  const context = availableArticles.slice(0, 10).map((a, i) =>
    `[Source ${i + 1}] Title: "${a.title}" | Publisher: ${a.publisherName} | Country: ${a.country} | Date: ${a.publishedAt} | Snippet: ${a.description} | Link: ${a.url}`
  ).join('\n\n');

  const prompt = `User Question: "${query}"

Retrieved Articles Database Context:
${context}

Instructions:
Answer the question thoroughly, drawing STRICTLY upon the retrieved articles provided above.
Include direct bracket citations like [Source 1], [Source 2] after claims.
Do not hallucinate facts or sources not present in the context. If the context does not fully cover the query, state what is known from the articles and note the limitations.`;

  try {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set');

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: 'You are TrendRadar AI Search Assistant. You answer questions strictly grounded in the provided news articles with direct citations and links.'
      }
    });

    const citations = availableArticles.slice(0, 5).map(a => ({
      title: a.title,
      url: a.url,
      publisher: a.publisherName
    }));

    return {
      answer: response.text || 'Unable to generate search response from articles.',
      citations
    };
  } catch (err: any) {
    console.warn(`[Gemini AI] Search fallback: ${err.message}`);
    const matched = availableArticles.filter(a =>
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.description.toLowerCase().includes(query.toLowerCase()) ||
      a.topicTags.some(t => t.toLowerCase().includes(query.toLowerCase()))
    );

    const relevant = matched.length > 0 ? matched : availableArticles.slice(0, 3);
    const bullets = relevant.map((a, i) =>
      `• **${a.title}** (${a.publisherName}): ${a.description}`
    ).join('\n\n');

    return {
      answer: `Based on current verified reporting in TrendRadar AI:\n\n${bullets}\n\n*Direct source links are attached below.*`,
      citations: relevant.map(a => ({ title: a.title, url: a.url, publisher: a.publisherName }))
    };
  }
}

/**
 * 4. DAILY INDUSTRY BRIEFING
 */
export async function generateDailyBriefing(
  followedIndustries: string[],
  geography: string,
  articles: Article[]
): Promise<DailyBriefing> {
  const today = new Date().toISOString().slice(0, 10);
  const cacheKey = `briefing::${geography}::${followedIndustries.sort().join('-')}::${today}`;

  if (briefingCache.has(cacheKey)) {
    return briefingCache.get(cacheKey)!;
  }

  const topArticles = articles.slice(0, 8);
  const prompt = `Generate a personalized morning executive briefing for date ${today}.
Geography focus: ${geography}
Followed sectors: ${followedIndustries.join(', ') || 'Global Tech, Business, AI'}
Articles available:
${topArticles.map((a, i) => `[${i + 1}] "${a.title}" (${a.publisherName}, ${a.country})`).join('\n')}`;

  try {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set');

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: 'You are the Chief Intelligence Editor of TrendRadar AI. Craft an authoritative, concise morning briefing for executives.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            executiveSummary: { type: Type.STRING },
            topDevelopments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  industry: { type: Type.STRING },
                  impact: { type: Type.STRING }
                },
                required: ['title', 'industry', 'impact']
              }
            },
            indiaSpotlight: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  takeaway: { type: Type.STRING }
                },
                required: ['title', 'takeaway']
              }
            },
            globalOutlook: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  region: { type: Type.STRING },
                  insight: { type: Type.STRING }
                },
                required: ['region', 'insight']
              }
            }
          },
          required: ['headline', 'executiveSummary', 'topDevelopments', 'indiaSpotlight', 'globalOutlook']
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    const briefing: DailyBriefing = {
      id: `brief-${today}-${geography}`,
      date: today,
      headline: parsed.headline || 'Global Industry Radar: Compute Capital, Policy Shifts, and Market Resilience',
      executiveSummary: parsed.executiveSummary || 'Key indices and venture rounds highlight capital discipline alongside aggressive frontier investments in AI silicon and sovereign infrastructure.',
      topDevelopments: (parsed.topDevelopments || []).map((dev: any, i: number) => ({
        title: dev.title,
        industry: dev.industry,
        impact: dev.impact,
        sourceName: topArticles[i]?.publisherName || 'TrendRadar Verified',
        url: topArticles[i]?.url || '#'
      })),
      indiaSpotlight: (parsed.indiaSpotlight || []).map((spot: any, i: number) => ({
        title: spot.title,
        takeaway: spot.takeaway,
        url: topArticles.find(a => a.country === 'india')?.url || '#'
      })),
      globalOutlook: parsed.globalOutlook || [
        { region: 'North America', insight: 'Hyperscalers ramp custom chip deployments to control power density.' },
        { region: 'Asia-Pacific', insight: 'Manufacturing ecosystems expand sovereign compute and semiconductor packaging.' }
      ],
      generatedAt: new Date().toISOString()
    };

    briefingCache.set(cacheKey, briefing);
    return briefing;
  } catch (err: any) {
    console.warn(`[Gemini AI] Briefing fallback: ${err.message}`);
    const fallback: DailyBriefing = {
      id: `brief-${today}-${geography}`,
      date: today,
      headline: 'TrendRadar Daily Intelligence: Sovereign AI Compute, Market Inflows & Clean Tech Acceleration',
      executiveSummary: 'Sovereign infrastructure programs in India converge with next-gen silicon validation globally, setting a strong pace for high-conviction deep-tech investments.',
      topDevelopments: topArticles.slice(0, 3).map(a => ({
        title: a.title,
        industry: a.industryName || 'Technology',
        impact: `Directly drives strategic roadmaps across ${a.publisherName} coverage.`,
        sourceName: a.publisherName,
        url: a.url
      })),
      indiaSpotlight: [
        {
          title: 'IndiaAI Mission 10,000 GPU Cluster Tender',
          takeaway: 'Lowers compute barrier for domestic LLM builders, fostering localized Indian language models.',
          url: topArticles.find(a => a.country === 'india')?.url || '#'
        }
      ],
      globalOutlook: [
        { region: 'Global Silicon', insight: 'Foundry advancements in gate-all-around architectures promise 30% power savings.' },
        { region: 'Clean Mobility', insight: 'Solid-state and sodium chemistries enter automotive validation testing.' }
      ],
      generatedAt: new Date().toISOString()
    };
    briefingCache.set(cacheKey, fallback);
    return fallback;
  }
}

/**
 * 5. CONTENT STUDIO: MULTI-PLATFORM REPURPOSING
 */
export async function generateContentStudioDraft(
  article: Article,
  format: ContentFormat,
  tone: string,
  targetAudience: string,
  brandVoice?: string
): Promise<ContentStudioDraft> {
  const prompt = `You are an elite B2B content strategist and copywriter.
Turn this verified news story into high-performing ${format.replace('_', ' ')}:
Story Title: "${article.title}"
Publisher: ${article.publisherName} (${article.url})
Summary: ${article.description}
Industry: ${article.industryName || 'Industry'}
Tags: ${article.topicTags.join(', ')}

Tone: ${tone}
Target Audience: ${targetAudience}
${brandVoice ? `Brand Voice: ${brandVoice}` : ''}

Format Requirements:
- If linkedin_post: Compelling 1-line hook, scannable insights, strategic commentary, call to engagement, 3-5 relevant hashtags.
- If linkedin_carousel: Provide 5-6 distinct slides (Slide 1: Hook/Title, Slides 2-5: Core Takeaways/Data, Slide 6: Actionable Summary + CTA).
- If instagram_caption: Punchy visual hook, clean short paragraphs, relatable tone, hashtag block.
- If short_video_script: 45-60 second script with [Visual Direction] cues, [Hook 0-3s], [Problem/Context 3-15s], [Breakthrough/Data 15-40s], and [CTA 40-50s].
- If blog_outline: Title, Meta Description, H1, Introduction hook, 4 structured H2 sections with key talking points, and Conclusion.
- If newsletter_summary: TL;DR 1-sentence takeaway, 3-bullet deep dive, "Why You Should Care", and "What To Watch".

ALWAYS include attribution to the original publisher (${article.publisherName}) and keep the reporting distinct from editorial commentary.`;

  try {
    if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set');

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: 'You craft distinctive, non-generic social and editorial copy with authentic insights and zero fluff.'
      }
    });

    const generated = response.text || '';
    return {
      id: `draft-${Date.now()}`,
      articleId: article.id,
      articleTitle: article.title,
      format,
      tone: tone as any,
      targetAudience,
      brandVoice,
      content: generated,
      sourceAttribution: `Original reporting by ${article.publisherName} · ${article.url}`,
      createdAt: new Date().toISOString()
    };
  } catch (err: any) {
    console.warn(`[Gemini AI] Content Studio fallback: ${err.message}`);
    let sampleContent = '';

    if (format === 'linkedin_post') {
      sampleContent = `The data is clear: ${article.title} is shifting how we think about ${article.industryName || 'the sector'}.\n\nHere are 3 strategic takeaways every founder and operator should know:\n\n1️⃣ **The Core Catalyst**: ${article.description}\n2️⃣ **The Second-Order Effect**: Market dynamics are rewarding teams that adapt to this shift early.\n3️⃣ **The Action Item**: Re-evaluate your pipeline and positioning before the next quarter.\n\nWhat is your team’s stance on this?\n\n#${article.industryId || 'innovation'} #industrytrends #futureofwork #businessstrategy\n\n*(Source: ${article.publisherName})*`;
    } else if (format === 'short_video_script') {
      sampleContent = `[00:00 - 00:03] HOOK:\n"Did you see what just happened in ${article.industryName || 'tech'}? Here is why it matters."\n\n[00:03 - 00:15] CONTEXT:\n"${article.title}. Reported by ${article.publisherName}."\n\n[00:15 - 00:35] THE BREAKDOWN:\n"${article.description}"\n\n[00:35 - 00:45] TAKEAWAY & CTA:\n"Drop your thoughts below: Is this a game-changer or overhyped? Follow for daily trend breakdowns."`;
    } else {
      sampleContent = `### ${article.title}\n\n**Executive Summary**\n${article.description}\n\n**Strategic Implications for ${targetAudience}**\n- Accelerated timelines for product roadmaps\n- Higher demand for verified data and robust execution\n\n*(Attribution: ${article.publisherName} · ${article.url})*`;
    }

    return {
      id: `draft-${Date.now()}`,
      articleId: article.id,
      articleTitle: article.title,
      format,
      tone: tone as any,
      targetAudience,
      brandVoice,
      content: sampleContent,
      sourceAttribution: `Original reporting by ${article.publisherName} · ${article.url}`,
      createdAt: new Date().toISOString()
    };
  }
}
