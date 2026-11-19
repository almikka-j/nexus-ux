'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

import { AI_CONTROL_STATEMENT, type AiReviewRiskDisplay } from './ai-review-tokens';

// ----------------------------------------------------------------------
// The building blocks of every "AI Review, Summary & Recommendation" block
// (G29) — AiReviewCard (compact + rich), the Call Report's System Validation
// card and its report view all use these, so the section reads the same on
// every page: neutral gray boxes with an uppercase gray title, the risk level
// as the only colored element (a tinted pill on the box's title row), and
// the AI Control Statement footnote.
// ----------------------------------------------------------------------

export function AiRiskPill({ risk }: { risk: AiReviewRiskDisplay }) {
  return (
    <Stack
      direction="row"
      spacing={0.75}
      alignItems="center"
      sx={{ px: 1.5, py: 0.5, borderRadius: '999px', bgcolor: risk.bg, flexShrink: 0 }}
    >
      <Iconify icon={risk.icon} width={15} sx={{ color: risk.color }} />
      <Typography sx={{ fontSize: 12, fontWeight: 800, color: risk.color, whiteSpace: 'nowrap' }}>
        {risk.label}
      </Typography>
    </Stack>
  );
}

export const aiReviewLabelSx = {
  fontSize: 11.5,
  fontWeight: 700,
  letterSpacing: '0.03em',
  textTransform: 'uppercase',
  color: '#8891A6',
} as const;

// The dense body type of the admin report rows (Credit Scoring etc.).
export const aiReviewTextSx = { fontSize: 12.5, color: '#3B4256', lineHeight: 1.5 } as const;

export function AiReviewBox({
  title,
  risk,
  children,
}: {
  title: string;
  /** Shown as a tinted pill on the title row. */
  risk?: AiReviewRiskDisplay;
  children: ReactNode;
}) {
  return (
    <Box sx={{ p: 2, borderRadius: '12px', bgcolor: '#FAFBFD', border: '1px solid #EEF0F5' }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1.5}
        sx={{ mb: 1, minHeight: risk ? 28 : undefined }}
      >
        <Typography sx={aiReviewLabelSx}>{title}</Typography>
        {risk && <AiRiskPill risk={risk} />}
      </Stack>
      {typeof children === 'string' ? <Typography sx={aiReviewTextSx}>{children}</Typography> : children}
    </Box>
  );
}

export function AiControlStatement({ text = AI_CONTROL_STATEMENT }: { text?: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ px: 0.5 }}>
      <Iconify icon="solar:shield-warning-bold-duotone" width={15} sx={{ color: '#8891A6', mt: 0.15, flexShrink: 0 }} />
      <Typography sx={{ fontSize: 11.5, color: '#98A2B3', lineHeight: 1.6 }}>
        <Box component="span" sx={{ fontWeight: 700, color: '#8891A6' }}>
          AI Control Statement —{' '}
        </Box>
        {text}
      </Typography>
    </Stack>
  );
}
