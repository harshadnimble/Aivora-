export type DeviceType = "Desktop" | "Mobile" | "Tablet";

export function getAppOrigin(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  const url = new URL(req.url);
  const proto =
    req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host =
    req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

export interface ParsedRequestContext {
  deviceType: DeviceType;
  browser: string;
  os: string;
  ipAddress: string;
  location: string;
  userAgent: string;
}

export function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.trim().split("@");
  if (!domain) return email;
  if (local.length <= 2) {
    return `${local[0] ?? "*"}***@${domain}`;
  }
  return `${local.slice(0, 2)}${"*".repeat(Math.min(5, Math.max(2, local.length - 2)))}@${domain}`;
}

export function parseUserAgent(ua: string): {
  deviceType: DeviceType;
  browser: string;
  os: string;
} {
  const s = ua || "";

  let deviceType: DeviceType = "Desktop";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(s)) {
    deviceType = "Tablet";
  } else if (
    /mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(
      s,
    )
  ) {
    deviceType = "Mobile";
  }

  let browser = "Unknown";
  if (/edg\//i.test(s)) browser = "Microsoft Edge";
  else if (/opr\//i.test(s) || /opera/i.test(s)) browser = "Opera";
  else if (/chrome|crios/i.test(s) && !/edg\//i.test(s)) browser = "Chrome";
  else if (/firefox|fxios/i.test(s)) browser = "Firefox";
  else if (/safari/i.test(s) && !/chrome|crios/i.test(s)) browser = "Safari";

  let os = "Unknown";
  if (/iphone|ipad|ipod/i.test(s)) os = "iOS";
  else if (/android/i.test(s)) os = "Android";
  else if (/mac os x|macintosh/i.test(s)) os = "macOS";
  else if (/windows/i.test(s)) os = "Windows";
  else if (/linux/i.test(s)) os = "Linux";

  return { deviceType, browser, os };
}

export function extractRequestContext(req: Request): ParsedRequestContext {
  const userAgent = req.headers.get("user-agent") || "Unknown";
  const { deviceType, browser, os } = parseUserAgent(userAgent);

  const forwardedFor = req.headers.get("x-forwarded-for");
  const ipAddress =
    forwardedFor?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "Unavailable";

  const city = req.headers.get("x-vercel-ip-city")?.trim();
  const region = req.headers.get("x-vercel-ip-country-region")?.trim();
  const country = req.headers.get("x-vercel-ip-country")?.trim();
  const locationParts = [city, region, country].filter(Boolean);
  const location =
    locationParts.length > 0
      ? decodeURIComponent(locationParts.join(", "))
      : "Unavailable";

  return {
    deviceType,
    browser,
    os,
    ipAddress,
    location,
    userAgent,
  };
}
