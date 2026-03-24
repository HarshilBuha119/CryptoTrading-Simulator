// ─── MASTER DESIGN TOKENS ─────────────────────────────────────────────────────
// Pure black-and-white glass theme. No cyan. No teal. No color chrome.
// Only green/red for market data signal — muted, never neon.

export const T = {
  // ── Backgrounds ─────────────────────────────────────────────────────────────
  bg:          "#000000",          // true black
  bg2:         "#0A0A0A",          // lifted black (card base)
  bg3:         "#111111",          // raised surface
  bg4:         "#181818",          // elevated card

  // ── Glass surfaces ───────────────────────────────────────────────────────────
  glass:       "rgba(255,255,255,0.04)",
  glassHover:  "rgba(255,255,255,0.07)",
  glassDark:   "rgba(255,255,255,0.025)",

  // ── Borders ──────────────────────────────────────────────────────────────────
  border:      "rgba(255,255,255,0.07)",
  borderMid:   "rgba(255,255,255,0.11)",
  borderHi:    "rgba(255,255,255,0.18)",

  // ── Shine (glass light reflection) ──────────────────────────────────────────
  shine:       "rgba(255,255,255,0.08)",
  shineZero:   "rgba(255,255,255,0.00)",

  // ── Typography ───────────────────────────────────────────────────────────────
  white:       "#FFFFFF",
  white90:     "rgba(255,255,255,0.90)",
  white60:     "rgba(255,255,255,0.60)",
  white30:     "rgba(255,255,255,0.30)",
  white12:     "rgba(255,255,255,0.12)",
  white06:     "rgba(255,255,255,0.06)",

  // ── Market signals (only place color appears) ────────────────────────────────
  green:       "#34C759",          // Apple-system green — muted, not neon
  greenText:   "#30D158",
  greenDim:    "rgba(52,199,89,0.10)",
  greenBorder: "rgba(52,199,89,0.18)",

  red:         "#FF3B30",          // Apple-system red — muted
  redText:     "#FF453A",
  redDim:      "rgba(255,59,48,0.10)",
  redBorder:   "rgba(255,59,48,0.18)",

  // ── Status indicator ─────────────────────────────────────────────────────────
  live:        "#34C759",          // same as green — keep it neutral
  liveDim:     "rgba(52,199,89,0.10)",
  liveBorder:  "rgba(52,199,89,0.22)",
};

// ── Reusable gradient presets ─────────────────────────────────────────────────
export const G = {
  // Card top-shine (light hitting glass from above)
  topShine:    [T.shine, T.shineZero],

  // Subtle depth gradient for cards
  card:        ["#111111", "#0D0D0D"],
  cardDeep:    ["#0F0F0F", "#080808"],

  // Page background
  page:        ["#000000", "#050505"],

  // White CTA button
  ctaWhite:    ["#FFFFFF", "#E8E8E8"],
  ctaWhiteDim: ["rgba(255,255,255,0.12)", "rgba(255,255,255,0.06)"],
};