import fs from "node:fs";
import { env } from "../config/env.js";

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

function parseSender(value) {
  const match = String(value || "").match(/^(.*?)\s*<([^<>]+)>$/);
  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, "").trim() || "Time Capsule",
      email: match[2].trim(),
    };
  }
  return { name: "Time Capsule", email: String(value || "").trim() };
}

const sender = parseSender(env.EMAIL_FROM);
const emailEnabled = Boolean(env.EMAIL_API_KEY && sender.email);

if (!emailEnabled) {
  console.warn(
    "EMAIL_API_KEY or EMAIL_FROM not set: emails will be printed to the console instead of sent."
  );
}

const loadTemplate = (name) =>
  fs.readFileSync(new URL(`../templates/${name}`, import.meta.url), "utf8");

const templates = {
  received: loadTemplate("capsuleReceived.html"),
  unlocked: loadTemplate("capsuleUnlocked.html"),
  verify: loadTemplate("verifyEmail.html"),
  reset: loadTemplate("resetPassword.html"),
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
export const verifyEmailLink = (token) => `${env.CLIENT_URL}/verify-email/${token}`;
export const resetPasswordLink = (token) => `${env.CLIENT_URL}/reset-password/${token}`;

export async function sendEmail({ to, subject, html, text }) {
  if (!emailEnabled) {
    // Forgetting the credentials in production must fail loudly, not silently "succeed".
    if (env.isProduction) {
      throw new Error("Email is not configured (EMAIL_API_KEY / EMAIL_FROM missing)");
    }
    console.log(`\n--- EMAIL (not sent, no EMAIL_API_KEY/EMAIL_FROM) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n------------------------------------------\n`);
    return;
  }

  const res = await fetch(BREVO_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": env.EMAIL_API_KEY,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Brevo error (${res.status}): ${body.message || res.statusText}`);
  }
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

// Sent on signup (and on resend) so only real inbox owners can view received capsules.
export async function sendVerificationEmail({ to, name, token }) {
  const link = verifyEmailLink(token);
  await sendEmail({
    to,
    subject: "Verify your Time Capsule email",
    html: render(templates.verify, { name, link }),
    text: `Hi ${name},\n\nVerify your email address to view capsules sent to you.\n\nOpen this link within 24 hours: ${link}`,
  });
}

// Sent when a user requests a password reset. Expires in 30 minutes.
export async function sendPasswordResetEmail({ to, name, token }) {
  const link = resetPasswordLink(token);
  await sendEmail({
    to,
    subject: "Reset your Time Capsule password",
    html: render(templates.reset, { name, link }),
    text: `Hi ${name},\n\nReset your Time Capsule password using this link (expires in 30 minutes, single use):\n${link}\n\nIf you did not request this, you can ignore this email.`,
  });
}
