import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { aiReviewTextSx } from 'src/components/admin-ui';

import type { buildCallReportVariance } from './call-report-risk';

// The "AO vs. System Assessment Variance" box body, shared by the Call
// Report form card and its report view.
export function AiVariance({
  variance,
  explanation,
  empty,
}: {
  variance: ReturnType<typeof buildCallReportVariance>;
  explanation: string;
  empty: string;
}) {
  if (variance.status === '') return <Typography sx={{ ...aiReviewTextSx, color: '#8891A6' }}>{empty}</Typography>;
  const noted = variance.status === 'noted';
  return (
    <Stack direction="row" spacing={1} alignItems="flex-start">
      <Iconify
        icon={noted ? 'solar:danger-triangle-bold-duotone' : 'solar:check-circle-bold-duotone'}
        width={16}
        sx={{ color: noted ? '#B36A05' : '#0C8A4F', mt: 0.15, flexShrink: 0 }}
      />
      <Typography sx={aiReviewTextSx}>
        {noted
          ? explanation || variance.explanation
          : 'None — the AO Preliminary Risk rating matches the system assessment.'}
      </Typography>
    </Stack>
  );
}
