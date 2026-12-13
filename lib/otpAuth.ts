import crypto from "node:crypto";
import nodemailer from "nodemailer";

export const OTP_COOKIE = "aivora_otp_challenge";
export const SESSION_COOKIE = "aivora_session";
export const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const MAX_OTP_ATTEMPTS = 5;

const DEFAULT_ADMIN_EMAIL = "contact.codepalette@gmail.com";

// Ephemeral fallback only for local dev when OTP_SECRET is not set in env.
const globalForOtp = globalThis as typeof globalThis & {
  __aivoraEphemeralSecret?: string;
};

function getSigningSecret(): string {
  const fromEnv = process.env.OTP_SECRET?.trim();
  if (fromEnv) return fromEnv;
  if (!globalForOtp.__aivoraEphemeralSecret) {
    globalForOtp.__aivoraEphemeralSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForOtp.__aivoraEphemeralSecret;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function hmacHex(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

function encodeSignedToken(data: object): string {
  const json = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = hmacHex(json);
  return `${json}.${sig}`;
}

function decodeSignedToken<T>(token: string | undefined): T | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const json = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!safeEqualHex(hmacHex(json), sig)) return null;
  try {
    return JSON.parse(Buffer.from(json, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export interface OtpChallenge {
  email: string;
  otpHash: string;
  expiresAt: number;
  attempts: number;
}

export function createOtpChallengeToken(email: string, otp: string): string {
  const normalized = normalizeEmail(email);
  const expiresAt = Date.now() + OTP_TTL_MS;
  const otpHash = hmacHex(`otp:${normalized}:${otp}:${expiresAt}`);
  const challenge: OtpChallenge = {
    email: normalized,
    otpHash,
    expiresAt,
    attempts: 0,
  };
  return encodeSignedToken(challenge);
}

export function verifyOtpChallengeToken(
  token: string | undefined,
  email: string,
  otpInput: string,
):
  | { ok: true; email: string }
  | { ok: false; error: string; nextToken?: string } {
  const challenge = decodeSignedToken<OtpChallenge>(token);
  if (!challenge) {
    return {
      ok: false,
      error: "No active verification code found. Please request a new OTP.",
    };
  }
  if (Date.now() > challenge.expiresAt) {
    return {
      ok: false,
      error: "This verification code has expired. Please request a new OTP.",
    };
  }
  const normalized = normalizeEmail(email);
  if (challenge.email !== normalized) {
    return {
      ok: false,
      error: "Email does not match the verification request. Request a new OTP.",
    };
  }
  if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
    return {
      ok: false,
      error: "Too many incorrect attempts. Please request a new OTP.",
    };
  }

  const candidateHash = hmacHex(
    `otp:${normalized}:${otpInput.trim()}:${challenge.expiresAt}`,
  );
  if (!safeEqualHex(candidateHash, challenge.otpHash)) {
    const nextAttempts = challenge.attempts + 1;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      return {
        ok: false,
        error: "Too many incorrect attempts. Please request a new OTP.",
      };
    }
    const nextToken = encodeSignedToken({
      ...challenge,
      attempts: nextAttempts,
    });
    return {
      ok: false,
      error: `Invalid OTP code (${MAX_OTP_ATTEMPTS - nextAttempts} attempts left).`,
      nextToken,
    };
  }

  return { ok: true, email: normalized };
}

export interface VerifiedSession {
  email: string;
  signedInAt: string;
  expiresAt: number;
}

export function createSessionToken(email: string): {
  token: string;
  session: VerifiedSession;
} {
  const session: VerifiedSession = {
    email: normalizeEmail(email),
    signedInAt: new Date().toISOString(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  return {
    token: encodeSignedToken(session),
    session,
  };
}

export function readSessionToken(
  token: string | undefined,
): VerifiedSession | null {
  const session = decodeSignedToken<VerifiedSession>(token);
  if (!session || Date.now() > session.expiresAt) return null;
  return session;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getEmailSenderConfig() {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const adminEmail =
    process.env.ADMIN_NOTIFY_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
  const fromEmail =
    process.env.EMAIL_FROM?.trim() ||
    smtpUser ||
    `Aivora <${adminEmail}>`;

  return {
    smtpUser,
    smtpPass,
    smtpHost,
    smtpPort,
    resendKey,
    adminEmail,
    fromEmail,
    configured: Boolean((smtpUser && smtpPass) || resendKey),
  };
}

async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const cfg = getEmailSenderConfig();
  if (!cfg.configured) {
    throw new Error(
      "Email delivery is not configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) or RESEND_API_KEY in .env.local.",
    );
  }

  if (cfg.smtpUser && cfg.smtpPass) {
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpPort === 465,
      auth: {
        user: cfg.smtpUser,
        pass: cfg.smtpPass,
      },
    });
    await transporter.sendMail({
      from: cfg.fromEmail,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return;
  }

  if (cfg.resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: cfg.fromEmail,
        to: [options.to],
        subject: options.subject,
        text: options.text,
        html: options.html,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Email provider error (${res.status}): ${detail}`);
    }
  }
}

export async function sendOtpEmail(recipientEmail: string, otp: string) {
  const safeEmail = escapeHtml(recipientEmail);
  const safeOtp = escapeHtml(otp);

  await sendMail({
    to: recipientEmail,
    subject: `${otp} is your Aivora sign-in code`,
    text: `Your Aivora sign-in verification code is: ${otp}\n\nThis code expires in 10 minutes. If you did not request this code, you can safely ignore this email.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1c1a16;">
        <h2 style="margin: 0 0 12px; font-size: 20px;">Sign in to Aivora</h2>
        <p style="margin: 0 0 16px; color: #62605a; font-size: 14px; line-height: 1.5;">
          Enter the verification code below to sign in as <strong>${safeEmail}</strong>:
        </p>
        <div style="margin: 20px 0; padding: 16px; border-radius: 12px; background: #faf8f4; border: 1px solid #ece8e0; text-align: center; font-size: 32px; font-weight: 700; letter-spacing: 0.25em; font-family: ui-monospace, monospace;">
          ${safeOtp}
        </div>
        <p style="margin: 0; color: #8c8980; font-size: 12px;">
          This code expires in 10 minutes. If you didn't request it, you can ignore this email.
        </p>
      </div>
    `,
  });
}

export async function sendAdminLoginAlert(details: {
  userEmail: string;
  signedInAt: string;
  ip: string;
  userAgent: string;
}) {
  const cfg = getEmailSenderConfig();
  const safeUser = escapeHtml(details.userEmail);
  const safeTime = escapeHtml(details.signedInAt);
  const safeIp = escapeHtml(details.ip);
  const safeUa = escapeHtml(details.userAgent);

  await sendMail({
    to: cfg.adminEmail,
    subject: `New Aivora sign-in: ${details.userEmail}`,
    text: [
      "A user signed in to Aivora via Email OTP.",
      "",
      `User Email: ${details.userEmail}`,
      `Time (UTC): ${details.signedInAt}`,
      `IP Address: ${details.ip}`,
      `Device: ${details.userAgent}`,
    ].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #1c1a16;">
        <h2 style="margin: 0 0 12px; font-size: 18px;">New Aivora User Login</h2>
        <p style="margin: 0 0 16px; color: #62605a; font-size: 14px;">
          Someone just verified an OTP and signed in to your website:
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #faf8f4; border: 1px solid #ece8e0; border-radius: 10px;">
          <tr><td style="padding: 10px 14px; color: #76716a; width: 120px;">User Email</td><td style="padding: 10px 14px; font-weight: 600;">${safeUser}</td></tr>
          <tr><td style="padding: 10px 14px; color: #76716a;">Time (UTC)</td><td style="padding: 10px 14px;">${safeTime}</td></tr>
          <tr><td style="padding: 10px 14px; color: #76716a;">IP Address</td><td style="padding: 10px 14px;">${safeIp}</td></tr>
          <tr><td style="padding: 10px 14px; color: #76716a;">Device</td><td style="padding: 10px 14px;">${safeUa}</td></tr>
        </table>
      </div>
    `,
  });
}
