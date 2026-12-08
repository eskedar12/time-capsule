import fs from "node:fs";
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

// Emails are sent through the Gmail API over HTTPS (port 443).
// Render's free plan blocks SMTP, so nodemailer's own sending cannot be used there.
const emailEnabled = Boolean(
  env.GMAIL_USER && env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET && env.GMAIL_REFRESH_TOKEN
);

if (!emailEnabled) {
  console.warn(
    "Gmail settings missing (GMAIL_USER / GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REFRESH_TOKEN): emails will be printed to the console instead of sent."
  );
}

const loadTemplate = (name) =>
  fs.readFileSync(new URL(`../templates/${name}`, import.meta.url), "utf8");

const templates = {
  received: loadTemplate("capsuleReceived.html"),
  unlocked: loadTemplate("capsuleUnlocked.html"),
};

// Titles and names come from users, so they must never be able to inject HTML.
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]
  );

const render = (template, vars) =>
  template.replace(/{{\s*(\w+)\s*}}/g, (_, key) => escapeHtml(vars[key] ?? ""));

const oneLine = (value) => String(value).replace(/[\r\n]+/g, " ");

const formatUtc = (date) =>
  `${new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(date))} UTC`;

export const openLink = (token) => `${env.CLIENT_URL}/open/${token}`;

// ---------------------------------------------------------------------------
// Gmail API sender
// ---------------------------------------------------------------------------
let cachedAccessToken = { value: null, expiresAt: 0 };

// Google access tokens last about an hour. Trade the long-lived refresh token for one.
async function getGmailAccessToken() {
  if (cachedAccessToken.value && Date.now() < cachedAccessToken.expiresAt - 60_000) {
    return cachedAccessToken.value;
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.access_token) {
    if (data.error === "invalid_grant") {
      throw new Error(
        "Gmail refresh token is no longer valid. Create a new one and update GMAIL_REFRESH_TOKEN."
      );
    }
    const reason =
      data.error_description || data.error?.message || data.error || response.status;
    throw new Error(`Google token error: ${reason}`);
  }

  cachedAccessToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return cachedAccessToken.value;
}

// Nodemailer is used here only to write the raw email (headers, UTF-8, HTML + text parts).
// It sends nothing itself.
const messageBuilder = nodemailer.createTransport({
  streamTransport: true,
  buffer: true,
  newline: "unix",
});

// "Capsule App <noreply@...>" -> "Capsule App". Gmail always sends from the Gmail account.
const displayName = (env.EMAIL_FROM.match(/^\s*"?([^"<]+?)"?\s*</) || [])[1] || "Time Capsule";

async function sendViaGmail({ to, subject, html, text }) {
  const { message } = await messageBuilder.sendMail({
    from: { name: displayName, address: env.GMAIL_USER },
    to,
    subject,
    html,
    text,
  });
  const raw = message.toString("base64url");

  for (let attempt = 0; attempt < 2; attempt++) {
    const accessToken = await getGmailAccessToken();
    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw }),
        signal: AbortSignal.timeout(20_000),
      }
    );

    if (response.ok) return;

    // The cached token may have been revoked early: get a fresh one and try once more.
    if (response.status === 401 && attempt === 0) {
      cachedAccessToken = { value: null, expiresAt: 0 };
      continue;
    }

    const body = await response.json().catch(() => ({}));
    throw new Error(
      `Gmail API error ${response.status}: ${body.error?.message || response.statusText}`
    );
  }
}

export async function sendEmail({ to, subject, html, text }) {
  if (!emailEnabled) {
    // Forgetting the credentials in production must fail loudly, not silently "succeed".
    if (env.isProduction) {
      throw new Error("Email is not configured (Gmail settings missing)");
    }
    console.log(`\n--- EMAIL (not sent, Gmail settings missing) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n------------------------------------------\n`);
    return;
  }

  await sendViaGmail({ to, subject, html, text });
}

// "Someone sent you a capsule" - sent right when it is created.
export async function sendCapsuleReceivedEmail({ to, senderName, title, unlockAt, token }) {
  const link = openLink(token);
  const unlockDate = formatUtc(unlockAt);
  await sendEmail({
    to,
    subject: oneLine(`${senderName} sent you a time capsule`),
    html: render(templates.received, { senderName, title, unlockDate, link }),
    text: `${senderName} sent you a time capsule called "${title}".\n\nIt is sealed until ${unlockDate}. We will email you again when it is ready.\n\nYour link: ${link}`,
  });
}

// "It's ready" - sent by the scheduler when the unlock time arrives.
export async function sendCapsuleUnlockedEmail({ to, fromLine, title, token }) {
  const link = openLink(token);
  await sendEmail({
    to,
    subject: oneLine(`Your time capsule "${title}" is ready to open`),
    html: render(templates.unlocked, { fromLine, title, link }),
    text: `A time capsule from ${fromLine} called "${title}" is ready to open.\n\nOpen it here: ${link}`,
  });
}
