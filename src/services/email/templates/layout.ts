import { BRAND_NAME } from "@/lib/brand";
/**
 * Shared FACTUM layout for every email the platform sends (FR-001, research
 * R16): documents, account emails, reminders, advisor deliveries and billing
 * or user notices all render through here so the brand is defined once.
 */
export const EMAIL_BRAND = BRAND_NAME;

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** Brand colours, inline for email clients (data-model §1). */
const EMAIL_COLORS = {
  ivory: "#F5F3EE",
  white: "#FFFFFF",
  graphite: "#252A34",
  ink: "#0B7468",
  turquoise: "#20B8A6",
  onTurquoise: "#1B1F27",
  soft: "#DDF4F0",
  softText: "#0A6157",
  muted: "#5E6370",
  border: "#E6E2D9",
} as const;

const FONT_STACK =
  "'Nunito','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

export interface EmailLayoutInput {
  /** Plain-text heading (escaped here). */
  title: string;
  /** Already-escaped HTML paragraphs/blocks for the body. */
  bodyHtml: string;
  /** The single primary action of the email. */
  action?: { label: string; url: string };
  /** Small print under the action (plain text, escaped here). */
  footnote?: string;
  /** Context chip above the heading, e.g. «Factura» (plain text). */
  eyebrow?: string;
  /** Issuer-first header: the sender business instead of FACTUM. */
  senderName?: string;
  /** Label/value rows shown in a summary box (plain text). */
  summary?: Array<{ label: string; value: string; emphasis?: boolean }>;
}

export function paragraph(text: string): string {
  return `<p style="margin:0 0 20px;font-size:16px;line-height:1.6;white-space:pre-wrap;color:${EMAIL_COLORS.graphite}">${escapeHtml(text)}</p>`;
}

/** Discreet small print block (plain text, escaped here). */
export function smallPrint(text: string): string {
  return `<p style="margin:0 0 20px;color:${EMAIL_COLORS.muted};font-size:13px;line-height:1.5">${escapeHtml(text)}</p>`;
}

function header(senderName: string | undefined): string {
  if (senderName) {
    const initials =
      senderName
        .split(/\s+/)
        .filter((word) => /^\p{L}/u.test(word))
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase() ?? "")
        .join("") || "·";
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;border-radius:10px;background:${EMAIL_COLORS.graphite};color:${EMAIL_COLORS.white};font-weight:900;font-size:15px">${escapeHtml(initials)}</td>
              <td style="padding-left:12px;font-size:17px;font-weight:800;color:${EMAIL_COLORS.graphite}">${escapeHtml(senderName)}</td>
            </tr></table>`;
  }
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td width="28" height="28" style="width:28px;height:28px;border-radius:8px;background:${EMAIL_COLORS.turquoise}" aria-hidden="true">&nbsp;</td>
              <td style="padding-left:10px;font-size:18px;font-weight:900;letter-spacing:0.06em;color:${EMAIL_COLORS.graphite}">${EMAIL_BRAND}</td>
            </tr></table>`;
}

function summaryBox(rows: NonNullable<EmailLayoutInput["summary"]>): string {
  const cells = rows
    .map(
      (row) => `<tr>
                <td style="padding:6px 0;color:${EMAIL_COLORS.muted};font-size:14px">${escapeHtml(row.label)}</td>
                <td align="right" style="padding:6px 0;font-size:${row.emphasis ? "20px" : "14px"};font-weight:${row.emphasis ? 900 : 700};color:${EMAIL_COLORS.graphite}">${escapeHtml(row.value)}</td>
              </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background:${EMAIL_COLORS.ivory};border-radius:14px">
            <tr><td style="padding:14px 18px">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${cells}</table>
            </td></tr>
          </table>`;
}

/**
 * Single 600 px table layout (research R13): inline styles, no web fonts or
 * images required, one primary turquoise button, brand footer.
 */
export function renderEmailLayout(input: EmailLayoutInput): string {
  const c = EMAIL_COLORS;
  const eyebrow = input.eyebrow
    ? `<p style="margin:0 0 12px"><span style="display:inline-block;border-radius:999px;background:${c.soft};color:${c.softText};padding:4px 12px;font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase">${escapeHtml(input.eyebrow)}</span></p>`
    : "";
  const action = input.action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px"><tr>
            <td align="center" style="border-radius:12px;background:${c.turquoise}">
              <a href="${escapeHtml(input.action.url)}" data-role="primary-action" style="display:inline-block;padding:14px 24px;border-radius:12px;color:${c.onTurquoise};font-size:16px;font-weight:800;text-decoration:none">${escapeHtml(input.action.label)}</a>
            </td>
          </tr></table>`
    : "";
  const footnote = input.footnote ? smallPrint(input.footnote) : "";
  const summary =
    input.summary && input.summary.length > 0 ? summaryBox(input.summary) : "";

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>${escapeHtml(input.title)}</title>
  </head>
  <body style="margin:0;padding:0;background:${c.ivory};color:${c.graphite};font-family:${FONT_STACK}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${c.ivory}">
      <tr><td align="center" style="padding:32px 12px">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
          <tr><td style="padding:0 8px 20px">
            ${header(input.senderName)}
          </td></tr>
          <tr><td style="background:${c.white};border:1px solid ${c.border};border-radius:20px;padding:32px">
          ${eyebrow}
          <h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;font-weight:900;color:${c.graphite}">${escapeHtml(input.title)}</h1>
          ${input.bodyHtml}
          ${summary}
          ${action}
          ${footnote}
          </td></tr>
          <tr><td align="center" data-role="brand-footer" style="padding:20px 8px 0;color:${c.muted};font-size:12px;line-height:1.5">
            ${input.senderName ? `Enviado con ${EMAIL_BRAND}` : `${EMAIL_BRAND} · Tú a lo tuyo. ${EMAIL_BRAND} al resto.`}
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}
