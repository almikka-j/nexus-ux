// ----------------------------------------------------------------------
// Canonical design tokens for the admin app — one color/shape per
// semantic meaning, so every chip, badge, card, and button converges on
// the same values instead of each screen picking its own near-identical
// hex. See docs/220-ui-ux-audit.md for the audit that produced this list.
// ----------------------------------------------------------------------

import type { ReviewStep } from 'src/auth/admin-context';

export type SemanticTone = 'success' | 'warning' | 'error' | 'neutral' | 'info';

export const TONE_COLORS: Record<SemanticTone, { bg: string; text: string; border: string; solid: string; solidHover: string }> = {
  success: { bg: '#E7F8F0', text: '#0C8A4F', border: '#C7EDDA', solid: '#12B76A', solidHover: '#0C8A4F' },
  warning: { bg: '#FEF0D6', text: '#B36A05', border: '#F4DBA3', solid: '#F79009', solidHover: '#B36A05' },
  error: { bg: '#FDE2DF', text: '#B32C22', border: '#F3C4BE', solid: '#F04438', solidHover: '#B32C22' },
  neutral: { bg: '#F5F6FA', text: '#8891A6', border: '#E1E4ED', solid: '#8891A6', solidHover: '#5A6273' },
  info: { bg: '#EEF1FE', text: '#3448B0', border: '#D6DCFA', solid: '#1C2A6E', solidHover: '#14205A' },
};

// Compact page shell and card rhythm established by Credit Scoring. Pages
// migrate to these shared values instead of retyping their own padding.
export const adminPageSx = {
  py: { xs: 3, md: 5 },
} as const;

export const ADMIN_CARD_STACK_SPACING = 2;
// Credit Scoring places its 16px title and 12px supporting line directly
// adjacent, relying on Typography line-height instead of an extra margin.
export const ADMIN_CARD_HEADING_GAP = 0;

// Standard white card container shared by every top-level section box
// across the admin app (Document Checklist, CI Fee, AI Summary, etc.).
// Text greys — the four the admin uses (2026-11-14; #98A1B3 / #A0A7B5 → muted,
// #667085 → secondary, #344054 → body). Use these, not a new grey.
export const ADMIN_TEXT = {
  strong: '#14172A',
  body: '#3B4256',
  secondary: '#5A6273',
  muted: '#8891A6',
  disabled: '#B0B6C3',
} as const;

// Corner radii — four steps: 8 small (chips, thumbnails), 10 controls (fields,
// buttons), 12 boxes / tables inside a card, 16 cards, side navs and dialogs.
export const ADMIN_RADIUS = { small: '8px', control: '10px', box: '12px', card: '16px' } as const;

export const adminCardSx = {
  p: { xs: 2, md: 2.5 },
  borderRadius: '16px',
  bgcolor: 'common.white',
  border: '1px solid #EBEDF3',
  boxShadow: '0 1px 2px rgba(20,23,42,0.04)',
} as const;

// Reusable typography roles for admin pages. Large page/report titles retain
// their own hierarchy; dense form cards use denseSubtitle for helper copy.
// The normal form field look (outlined, 10px radius, 13px text) — the
// Call Report's fieldSx, shared so other forms stop redefining it.
export const adminFieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' },
  // A select's text sat ~1.5px higher than a text input's; fill its line box.
  '& .MuiSelect-select': { lineHeight: '1.4375em' },
  // The input is 13px, so MUI's notch (legend at 0.75em) came out 9.75px wide-text while the
  // floating label is 12px (16px × 0.75) — the border line ran into the label's end.
  // Size the notch text like the label so the gap fits it exactly.
  '& .MuiOutlinedInput-notchedOutline legend': { fontSize: 12 },
} as const;

export const adminTypographySx = {
  pageTitle: {
    fontSize: 30,
    fontWeight: 800,
    color: '#14172A',
    letterSpacing: '-0.02em',
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#5A6273',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 800,
    color: '#14172A',
  },
  cardSubtitle: {
    fontSize: 13.5,
    color: '#8891A6',
  },
  denseSubtitle: {
    fontSize: 12,
    color: '#8891A6',
  },
  body: {
    fontSize: 13.5,
    color: '#3B4256',
    lineHeight: 1.6,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: 600,
    color: '#3B4256',
  },
  subSectionLabel: {
    fontSize: 12,
    fontWeight: 700,
    color: '#8891A6',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  tableHeader: {
    fontSize: 11,
    fontWeight: 700,
    color: '#8891A6',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  meta: {
    fontSize: 11.5,
    color: '#8891A6',
  },
} as const;

// Outlined navy "View / Request / secondary" button, the app's most
// duplicated button sx block.
export const outlinedNavyButtonSx = {
  color: '#1C2A6E',
  borderColor: '#C7CEEA',
  borderRadius: '10px',
  '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' },
} as const;

// Primary navy contained button (2026-11-14) — was hand-repeated in ~37
// places with 9px / 10px radii and with or without a shadow. Spread it and add
// only the button's own spacing: sx={{ ...primaryNavyButtonSx, px: 2.5 }}.
export const primaryNavyButtonSx = {
  bgcolor: '#1C2A6E',
  borderRadius: '10px',
  boxShadow: 'none',
  '&:hover': { bgcolor: '#14205A', boxShadow: 'none' },
} as const;

// Bordered gray icon button ("⋮" more-actions trigger), with the hover
// state most instances of this control were previously missing.
export const iconButtonBorderedSx = {
  color: '#5A6273',
  border: '1px solid #E1E4ED',
  borderRadius: '10px',
  '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' },
} as const;

// Which semantic tone each pipeline step's status pill renders in — shared
// by the Application List table's Status column and
// ApplicationReviewHeader's step pill, so a step reads the same color
// whichever screen it's viewed from. Keyed by step (not by
// review.creditChecking.decision) since the pill shows which stage an
// application is at, not its decision.
export const STEP_TONE: Record<ReviewStep, SemanticTone> = {
  creditChecking: 'warning',
  reconsideration: 'error',
  callReport: 'info',
  requirementChecklist: 'success',
  creditInvestigation: 'info',
  appraisal: 'info',
  financialEvaluation: 'info',
  creditScoring: 'info',
  creditApproval: 'info',
  presentation: 'info',
  reviewsApproval: 'info',
  legal: 'info',
};
