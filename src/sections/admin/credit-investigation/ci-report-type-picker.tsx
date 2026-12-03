// src/sections/admin/credit-investigation/ci-report-type-picker.tsx
'use client';

import { useRouter } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { adminCardSx, adminTypographySx, outlinedNavyButtonSx } from 'src/components/admin-ui';

// ----------------------------------------------------------------------
// "CI Report" card on the Credit Investigation page: one row — title and
// subtitle on the left, a Consumer and a Commercial button on the right. An
// officer can do either or both; each button opens that report on its own
// page (paths.admin.creditInvestigationReport), where its Preview lives.
// Once the application is Proceeded (creditInvestigation.decision ===
// 'approved') the buttons read "View {Type} Report" and go to that report's
// read-only page (the CI Report result page, same tab; its Back returns here)
// instead of the form.
// Both types' fields live on the one CiReport object, so neither report
// ever clears the other.
// ----------------------------------------------------------------------

export type CiReportFormType = 'commercial' | 'consumer';

export const CI_REPORT_TYPE_OPTIONS: { value: CiReportFormType; label: string }[] = [
  { value: 'consumer', label: 'Consumer' },
  { value: 'commercial', label: 'Commercial' },
];

export function CiReportTypePicker() {
  const router = useRouter();
  const { signUpData } = useRegistration();
  const { review, setCiReport } = useAdmin();
  const current = review.creditInvestigation.report.type;
  const proceeded = review.creditInvestigation.decision === 'approved';

  if (!signUpData) return null;

  const id = encodeURIComponent(signUpData.email);

  const open = (type: CiReportFormType) => {
    if (current !== type) setCiReport({ type });
    router.push(paths.admin.creditInvestigationReport(id, type));
  };

  const view = (type: CiReportFormType) => router.push(paths.admin.creditInvestigationResult(id, type, true));

  return (
    <Box sx={adminCardSx}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={1.5}
      >
        <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ minWidth: 0 }}>
          <Iconify icon="solar:document-text-bold-duotone" width={18} sx={{ color: '#8891A6', mt: 0.25, flexShrink: 0 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>CI Report</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              Site-visit findings, employment and residence checks, and the preliminary recommendation.
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={1} flexShrink={0}>
          {CI_REPORT_TYPE_OPTIONS.map((option) => (
            <Button
              key={option.value}
              onClick={() => (proceeded ? view(option.value) : open(option.value))}
              variant="outlined"
              startIcon={<Iconify icon="solar:document-text-bold-duotone" width={16} />}
              sx={{ ...outlinedNavyButtonSx, px: 2 }}
            >
              {proceeded ? `View ${option.label} Report` : option.label}
            </Button>
          ))}
        </Stack>
      </Stack>
    </Box>
  );
}
