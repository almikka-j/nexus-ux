import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { adminTypographySx } from './admin-tokens';

// The heading a process-page card opens with (G44, 2026-11-26): the card title
// and its subtitle on the left, an optional action (button, badge, note) on the
// right. Extracted from Credit Scoring's cards; used by Credit Scoring and
// Presentation. Put it first inside an `adminCardSx` box.
export function AdminCardHeading({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      justifyContent="space-between"
      alignItems="flex-start"
      gap={1.5}
      sx={{ mb: 2 }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
        {subtitle && (
          <Typography component="div" sx={adminTypographySx.denseSubtitle}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
    </Stack>
  );
}
