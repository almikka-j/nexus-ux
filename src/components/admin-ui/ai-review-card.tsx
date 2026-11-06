'use client';

import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { CollapsibleSection } from 'src/components/collapsible-section';

import { AiReviewBox, AiControlStatement } from './ai-review-box';
import type { AiReviewRiskDisplay } from './ai-review-tokens';
import { AiRecommendationSummary } from './ai-recommendation-summary';
import { ADMIN_CARD_HEADING_GAP } from './admin-tokens';
import type { InitialCreditCheckingResult } from '../../sections/admin/initial-credit-checking-risk';

// ----------------------------------------------------------------------
// The one "AI review, summary & recommendation" card, shared by Initial
// Credit Checking, Requirement Checklist, Credit Investigation, and
// Financial Evaluation.
//
// One visual pattern — a CollapsibleSection with a magic-stick icon, the
// shared gray AiReviewBox blocks (risk as a tinted pill only — G29), and the
// AI Control Statement footnote — driven by
// optional content slots so each screen shows only what it actually
// computes:
//
//  - RICH variant (Initial Credit Checking): pass `richResult`. Renders
//    AiRecommendationSummary (Overall Assessment + AI Summary sub-groups +
//    Recommended Action + Review Basis + Required Verification + its own
//    Control Statement footnote).
//  - COMPACT variant (the three document-readiness screens): pass `risk` +
//    `summary` + `recommendation`. Renders an "AI Summary" box, an "AI
//    Recommendation" box (risk shown as a pill, not in the heading), and
//    the Control Statement footnote.
//
// `footer` renders extra card content below the AI blocks (Initial Credit
// Checking's "View Initial Credit Checking Result" row + its divider).
// ----------------------------------------------------------------------

const AI_CARD_ICON = 'solar:magic-stick-3-bold-duotone';
const DEFAULT_TITLE = 'AI review, summary & recommendation';

type AiReviewCardProps = {
  /** Header icon. Defaults to the magic-stick glyph. */
  icon?: string;
  title?: string;
  subtitle?: ReactNode;

  /** Collapse state. Omit both for an always-open card with no chevron. */
  expanded?: boolean;
  onToggle?: () => void;

  // --- RICH variant ---
  /** The full Initial-Credit-Checking result. Takes precedence over the compact slots. */
  richResult?: InitialCreditCheckingResult;

  // --- COMPACT variant ---
  risk?: AiReviewRiskDisplay;
  summary?: string;
  recommendation?: string;

  /**
   * Show the AI Control Statement footnote. Default: true. Ignored for the
   * rich variant, which already renders its own copy.
   */
  showControlStatement?: boolean;

  /** Extra content rendered inside the card, below the AI blocks. */
  footer?: ReactNode;

  /** Optional page-scoped shell override while admin screens migrate density. */
  sx?: SxProps<Theme>;

  /** Compacts the rich Initial Credit Checking body without changing other consumers. */
  density?: 'default' | 'compact';
};

export function AiReviewCard({
  icon = AI_CARD_ICON,
  title = DEFAULT_TITLE,
  subtitle,
  expanded,
  onToggle,
  richResult,
  risk,
  summary,
  recommendation,
  showControlStatement = true,
  footer,
  sx,
  density = 'default',
}: AiReviewCardProps) {
  const collapsibleProps =
    expanded === undefined ? {} : { expanded, onToggle };
  const compact = density === 'compact';

  return (
    <Box
      sx={[
        {
          p: { xs: 3, md: 4 },
          borderRadius: '16px',
          bgcolor: 'common.white',
          border: '1px solid #EBEDF3',
          boxShadow: '0 1px 2px rgba(20,23,42,0.04)',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <CollapsibleSection
        icon={icon}
        title={title}
        subtitle={subtitle}
        titleFontWeight={compact ? 800 : undefined}
        subtitleSx={compact ? { fontSize: 12, mt: ADMIN_CARD_HEADING_GAP } : undefined}
        bodySx={compact ? { pt: 1.5 } : undefined}
        {...collapsibleProps}
      >
        <Stack spacing={compact ? 1.5 : 2}>
          {richResult ? (
            <AiRecommendationSummary result={richResult} compact={compact} />
          ) : (
            <>
              {summary !== undefined && <AiReviewBox title="AI Summary">{summary}</AiReviewBox>}

              {recommendation !== undefined && risk && (
                <AiReviewBox title="AI Recommendation" risk={risk}>
                  {recommendation}
                </AiReviewBox>
              )}

              {showControlStatement && <AiControlStatement />}
            </>
          )}

          {footer}
        </Stack>
      </CollapsibleSection>
    </Box>
  );
}
