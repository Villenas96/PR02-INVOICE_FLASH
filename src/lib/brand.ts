/**
 * FACTUM brand constants and design tokens (Mini Brand Book).
 * Single source of truth mirrored by `src/app/globals.css` (`:root`);
 * `tests/unit/brand-contrast.test.ts` keeps both in sync and checks WCAG contrast.
 */

export const BRAND_NAME = "FACTUM";
export const BRAND_TAGLINE = "Tú a lo tuyo. FACTUM al resto.";
export const BRAND_PROMISE =
  "Factura rápido, organiza tus clientes y controla tus cobros sin montar un ERP.";

/** CSS custom properties declared in `:root` of globals.css. */
export const BRAND_CSS_VARS = {
  "--background": "#F5F3EE",
  "--foreground": "#252A34",
  "--card": "#FFFFFF",
  "--card-foreground": "#252A34",
  "--popover": "#FFFFFF",
  "--popover-foreground": "#252A34",
  "--primary": "#20B8A6",
  "--primary-foreground": "#1B1F27",
  "--secondary": "#252A34",
  "--secondary-foreground": "#F5F3EE",
  "--muted": "#ECE8DF",
  "--muted-foreground": "#5E6370",
  "--accent": "#DDF4F0",
  "--accent-foreground": "#0A6157",
  "--border": "#E6E2D9",
  "--input": "#8A8577",
  "--ring": "#0B7468",
  "--destructive": "#9B2619",
  "--brand-ink": "#0B7468",
  "--brand-soft": "#DDF4F0",
  "--brand-ink-on-dark": "#7FDCCF",
  "--surface-sunken": "#FBFAF7",
  "--chart-1": "#20B8A6",
  "--chart-2": "#0B7468",
  "--chart-3": "#E8A93A",
  "--chart-4": "#5B7FC4",
  "--chart-5": "#252A34",
  "--sidebar": "#FFFFFF",
  "--sidebar-foreground": "#252A34",
  "--sidebar-primary": "#20B8A6",
  "--sidebar-primary-foreground": "#1B1F27",
  "--sidebar-accent": "#DDF4F0",
  "--sidebar-accent-foreground": "#0A6157",
  "--sidebar-border": "#E6E2D9",
  "--sidebar-ring": "#0B7468",
} as const;

export type PaymentStatusKey =
  | "paid"
  | "pending"
  | "partial"
  | "overdue"
  | "draft";

/** Status chip colours (background / text), data-model §2. */
export const STATUS_COLORS: Record<
  PaymentStatusKey,
  { bg: string; fg: string }
> = {
  paid: { bg: "#DDF4F0", fg: "#0A6157" },
  pending: { bg: "#FCEFD6", fg: "#7A4F00" },
  partial: { bg: "#E4EBF8", fg: "#2B4A85" },
  overdue: { bg: "#FBE3E0", fg: "#9B2619" },
  draft: { bg: "#ECE8DF", fg: "#3D424D" },
};

type Pair = { name: string; fg: string; bg: string; large?: boolean };

const v = BRAND_CSS_VARS;

export const BRAND_TOKENS = {
  cssVars: BRAND_CSS_VARS,
  status: STATUS_COLORS,
  /** Text over background pairs used in the UI (≥ 4.5:1, or 3:1 when large). */
  textPairs: [
    {
      name: "foreground/background",
      fg: v["--foreground"],
      bg: v["--background"],
    },
    { name: "foreground/card", fg: v["--foreground"], bg: v["--card"] },
    {
      name: "primary-foreground/primary",
      fg: v["--primary-foreground"],
      bg: v["--primary"],
    },
    {
      name: "secondary-foreground/secondary",
      fg: v["--secondary-foreground"],
      bg: v["--secondary"],
    },
    {
      name: "muted-foreground/card",
      fg: v["--muted-foreground"],
      bg: v["--card"],
    },
    {
      name: "muted-foreground/background",
      fg: v["--muted-foreground"],
      bg: v["--background"],
    },
    {
      name: "muted-foreground/muted",
      fg: v["--muted-foreground"],
      bg: v["--muted"],
    },
    {
      name: "accent-foreground/accent",
      fg: v["--accent-foreground"],
      bg: v["--accent"],
    },
    { name: "brand-ink/card", fg: v["--brand-ink"], bg: v["--card"] },
    {
      name: "brand-ink/background",
      fg: v["--brand-ink"],
      bg: v["--background"],
    },
    {
      name: "brand-ink/surface-sunken",
      fg: v["--brand-ink"],
      bg: v["--surface-sunken"],
    },
    {
      name: "brand-ink-on-dark/secondary",
      fg: v["--brand-ink-on-dark"],
      bg: v["--secondary"],
    },
    { name: "destructive/card", fg: v["--destructive"], bg: v["--card"] },
    { name: "overdue-label/secondary", fg: "#FFB4A8", bg: v["--secondary"] },
    ...Object.entries(STATUS_COLORS).map(([k, c]) => ({
      name: `status-${k}`,
      fg: c.fg,
      bg: c.bg,
    })),
  ] satisfies Pair[] as Pair[],
  /** Non-text UI components (control borders, focus ring) — ≥ 3:1 (WCAG 1.4.11). */
  controlPairs: [
    { name: "input/card", fg: v["--input"], bg: v["--card"] },
    {
      name: "input/surface-sunken",
      fg: v["--input"],
      bg: v["--surface-sunken"],
    },
    { name: "ring/card", fg: v["--ring"], bg: v["--card"] },
    { name: "ring/background", fg: v["--ring"], bg: v["--background"] },
  ] satisfies Pair[] as Pair[],
} as const;

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Invalid hex colour: ${hex}`);
  const n = Number.parseInt(m[1], 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

/** WCAG 2.1 contrast ratio between two #RRGGBB colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
