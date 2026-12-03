// src/sections/admin/credit-investigation/ci-report-form-view.tsx
'use client';

import { useMemo, useEffect } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  TONE_COLORS,
  adminPageSx,
  adminCardSx,
  outlinedNavyButtonSx,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { CiReportCard } from './ci-report-card';
import { useCiSampleData } from './use-ci-sample-data';
import { CiReportPreviewCard } from './ci-report-actions';

import type { CiReportFormType } from './ci-report-type-picker';

// ----------------------------------------------------------------------
// The Commercial or Consumer CI Report form on its own page
// (/admin/applications/[id]/credit-investigation/{commercial|consumer}),
// opened from the CI Report card on the Credit Investigation page. The page
// is the form only — a "Back to Credit Investigation" link and an autosave
// note (every edit is written to state as it's typed), then the form. Preview
// sits under the form, beside its section nav; "Proceed application?" stays
// on the Credit Investigation page.
// ----------------------------------------------------------------------

export function CiReportFormView({ type }: { type: CiReportFormType }) {
  const { signUpData } = useRegistration();
  const { review, setCiReport } = useAdmin();
  const { report, ciFeeStatus } = review.creditInvestigation;
  const sampleData = useCiSampleData();
  const { isSampleFilled } = sampleData;

  // An officer can do both reports — both types' fields live on the one
  // CiReport and nothing is cleared. report.type records the last report
  // opened, which pages that show a single CI Report (CI Fee approval,
  // Credit Approval's report link) still read.
  useEffect(() => {
    if (report.type !== type) setCiReport({ type });
  }, [report.type, type, setCiReport]);

  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'sample-data',
          label: isSampleFilled ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: isSampleFilled ? () => sampleData.clear(type) : () => sampleData.fill(type),
        },
      ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [isSampleFilled, type]
    )
  );

  if (!signUpData) return null;

  const backHref = paths.admin.creditInvestigation(encodeURIComponent(signUpData.email));
  const label = type === 'commercial' ? 'Commercial' : 'Consumer';
  const unlocked = ciFeeStatus === 'approved' || ciFeeStatus === 'not-applicable';

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      {/* Form only: a back link and the autosave note, then the report. */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
        flexWrap="wrap"
        rowGap={1}
        sx={{ mb: 2.5 }}
      >
        <Link
          component={RouterLink}
          href={backHref}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            fontSize: 13.5,
            fontWeight: 600,
            color: '#5A6273',
            '&:hover': { color: '#1C2A6E' },
          }}
        >
          <Iconify icon="eva:arrow-ios-back-fill" width={16} />
          Back to Credit Investigation
        </Link>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ color: TONE_COLORS.success.text }}>
          <Iconify icon="solar:check-circle-bold-duotone" width={16} />
          <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>Auto-saved — changes save as you type.</Typography>
        </Stack>
      </Stack>

      {unlocked ? (
        <CiReportCard
          type={type}
          footer={<CiReportPreviewCard type={type} />}
        />
      ) : (
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          <Box
            sx={{ ...adminCardSx, bgcolor: '#F9FAFC', border: '1px dashed #E1E4ED', boxShadow: 'none', textAlign: 'center' }}
          >
            <Iconify icon="solar:lock-keyhole-bold-duotone" width={26} sx={{ color: '#C7CCDA', mb: 1 }} />
            <Typography sx={{ fontSize: 13, color: '#8891A6', mb: 1.5 }}>
              The {label} CI Report unlocks once the Credit Investigation Fee is approved or marked as not applicable.
            </Typography>
            <Button
              component={RouterLink}
              href={backHref}
              variant="outlined"
              size="small"
              sx={{ ...outlinedNavyButtonSx, px: 2 }}
            >
              Go to Credit Investigation Fee
            </Button>
          </Box>
        </Stack>
      )}
    </Container>
  );
}
