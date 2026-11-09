import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { adminTypographySx } from 'src/components/admin-ui';

// The heading every Credit Scoring card opens with: title + subtitle on the
// left, an optional status (badge or note) on the right.
export function CreditScoringCardHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      justifyContent="space-between"
      alignItems={{ xs: 'flex-start', sm: 'flex-start' }}
      gap={1.5}
      sx={{ mb: 2 }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
        <Typography component="div" sx={adminTypographySx.denseSubtitle}>
          {subtitle}
        </Typography>
      </Box>
      {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
    </Stack>
  );
}
