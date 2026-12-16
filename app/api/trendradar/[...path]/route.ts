import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/adminAuth";
import { db } from "@/lib/trendradar/db";
import {
  generateContentStudioDraft,
  generateDailyBriefing,
  generateIndustryIntelligence,
  searchNewsAI,
  summarizeArticle,
} from "@/lib/trendradar/ai/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

type RouteContext = { params: Promise<{ path: string[] }> };
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (message: string, status = 400) => json({ error: message }, status);
const safeError = (err: unknown) => err instanceof Error ? err.message.slice(0, 500) : "TrendRadar request failed.";
function originAllowed(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(req.url).host; } catch { return false; }
}
async function userId() {
  const session = await getServerSession();
  return session?.userId || "guest-user";
}
async function body(req: NextRequest): Promise<Record<string, any>> {
  try { return await req.json(); } catch { return {}; }
}

export async function GET(req: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const key = path.join("/");
  const query = req.nextUrl.searchParams;
  const uid = await userId();
  try {
    if (key === "industries") return json({ industries: db.getIndustries() });
    if (key === "sources") return json({ sources: db.getSources() });
    if (key === "bookmarks") return json({ bookmarks: db.getBookmarks(uid) });
    if (key === "watchlists") return json({ watchlists: db.getWatchlists(uid) });
    if (key === "stats") return json(db.getStats());
    if (key === "user/profile") return json(db.getUserPreferences(uid));
    if (key === "news") return json(db.getArticles({
      country: query.get("country") as any,
      industryId: query.get("industryId") || undefined,
      timeWindow: query.get("timeWindow") as any,
      query: query.get("query") || undefined,
      page: Number(query.get("page") || 1),
      limit: Number(query.get("limit") || 15),
    }));
    if (key === "trends") return json({ trends: db.getTrendingTopics({
      geography: query.get("geography") as any,
      industryId: query.get("industryId") || undefined,
      timeWindow: query.get("timeWindow") as any,
    }) });
    if (key === "briefing") {
      const prefs = db.getUserPreferences(uid);
      const articles = db.getArticles({ limit: 20 }).articles;
      return json(await generateDailyBriefing(prefs.followedIndustries, query.get("geography") || "india", articles));
    }
    return error("TrendRadar endpoint not found.", 404);
  } catch (err) { return error(safeError(err), 500); }
}

export async function POST(req: NextRequest, context: RouteContext) {
  if (!originAllowed(req)) return error("Cross-site requests are not allowed.", 403);
  const { path } = await context.params;
  const key = path.join("/");
  const uid = await userId();
  const data = await body(req);
  try {
    if (key === "sources/sync") return json(await db.syncActiveFeeds());
    if (key === "bookmarks") {
      const saved = db.addBookmark(uid, String(data.articleId || ""), typeof data.notes === "string" ? data.notes : undefined);
      return saved ? json(saved, 201) : error("Article not found or already saved.", 404);
    }
    if (key === "watchlists") {
      const name = typeof data.name === "string" ? data.name.trim().slice(0, 100) : "";
      const queryKeywords = Array.isArray(data.queryKeywords)
        ? data.queryKeywords
            .filter((keyword: unknown): keyword is string => typeof keyword === "string")
            .map((keyword: string) => keyword.trim().slice(0, 100))
            .filter(Boolean)
            .slice(0, 20)
        : [];
      if (!name || !queryKeywords.length) return error("Name and at least one keyword are required.");
      const watchlistInput: { name: string; queryKeywords: string[]; industryIds?: string[]; alertThreshold?: number } = {
        name,
        queryKeywords,
        ...(Array.isArray(data.industryIds)
          ? { industryIds: data.industryIds.filter((id: unknown): id is string => typeof id === "string").slice(0, 20) }
          : {}),
        ...(typeof data.alertThreshold === "number" && Number.isFinite(data.alertThreshold)
          ? { alertThreshold: Math.min(100, Math.max(0, data.alertThreshold)) }
          : {}),
      };
      return json(db.createWatchlist(uid, watchlistInput), 201);
    }
    const summary = key.match(/^news\/([^/]+)\/summarize$/);
    if (summary) {
      const article = db.getArticleById(decodeURIComponent(summary[1]));
      if (!article) return error("Article not found.", 404);
      return json(await summarizeArticle(article));
    }
    if (key === "ai/intelligence") return json(await generateIndustryIntelligence(String(data.industryId || ""), String(data.industryName || "Industry"), db.getArticles({ industryId: data.industryId, limit: 10 }).articles));
    if (key === "ai/search") {
      if (typeof data.query !== "string" || !data.query.trim()) return error("Query parameter is required.");
      return json(await searchNewsAI(data.query.slice(0, 1000), db.getArticles({ limit: 30 }).articles));
    }
    if (key === "ai/content-studio") {
      const article = db.getArticleById(String(data.articleId || ""));
      if (!article) return error("Article not found.", 404);
      return json(await generateContentStudioDraft(article, data.format || "linkedin_post", data.tone || "authoritative", data.targetAudience || "Industry Professionals", data.brandVoice));
    }
    return error("TrendRadar endpoint not found.", 404);
  } catch (err) { return error(safeError(err), 500); }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  if (!originAllowed(req)) return error("Cross-site requests are not allowed.", 403);
  const { path } = await context.params;
  const data = await body(req);
  if (path[0] === "sources" && path[1]) {
    const updated = db.toggleSource(decodeURIComponent(path[1]), Boolean(data.enabled));
    return updated ? json(updated) : error("Source not found.", 404);
  }
  return error("TrendRadar endpoint not found.", 404);
}

export async function PUT(req: NextRequest, context: RouteContext) {
  if (!originAllowed(req)) return error("Cross-site requests are not allowed.", 403);
  const { path } = await context.params;
  if (path.join("/") !== "user/profile") return error("TrendRadar endpoint not found.", 404);
  return json(db.updateUserPreferences(await userId(), await body(req)));
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  if (!originAllowed(req)) return error("Cross-site requests are not allowed.", 403);
  const { path } = await context.params;
  const uid = await userId();
  if (path[0] === "bookmarks" && path[1]) return json({ success: db.removeBookmark(uid, decodeURIComponent(path[1])) });
  if (path[0] === "watchlists" && path[1]) return json({ success: db.deleteWatchlist(uid, decodeURIComponent(path[1])) });
  return error("TrendRadar endpoint not found.", 404);
}
