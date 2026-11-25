'use client';

import { useEffect } from 'react';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { TONE_COLORS, adminCardSx, STEP_TONE, adminTypographySx, formatAdminDate } from 'src/components/admin-ui';
import { AGING_LEVEL_COLORS, formatAging, getAgingLevel } from 'src/utils/format-aging';
import { getLoanNumber } from 'src/utils/get-loan-number';

import type { ReviewStep } from 'src/auth/admin-context';

// ----------------------------------------------------------------------

type ApplicationReviewHeaderProps = {
  step: string;
  reviewStep?: ReviewStep;
  hideApplicationCard?: boolean;
  applicationSummaryStyle?: boolean;
  /** Optional extra chip/badge rendered next to the applicant name, e.g. a "Sample" tag. */
  extraBadge?: ReactNode;
};

// "Nov 12, 2026 · 09:05 AM" — when this step was started / completed.
function formatStepStamp(iso: string) {
  const date = new Date(iso);
  return `${formatAdminDate(date, { time: true })}`;
}

export function ApplicationReviewHeader({
  step,
  reviewStep,
  hideApplicationCard = false,
  applicationSummaryStyle = false,
  extraBadge,
}: ApplicationReviewHeaderProps) {
  const { signUpData, application } = useRegistration();
  const { review, markStepEntered } = useAdmin();

  useEffect(() => {
    if (reviewStep) markStepEntered(reviewStep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewStep]);

  if (!signUpData) return null;

  // Back returns to the list the page belongs to (2026-11-26): the three intake
  // steps live in Account Solicitation; every later step has its own list
  // (e.g. Presentation → the Presentation list).
  const INTAKE_STEPS: ReviewStep[] = ['creditChecking', 'callReport', 'requirementChecklist'];
  const listHref =
    reviewStep && !INTAKE_STEPS.includes(reviewStep) ? paths.admin.applicationsByStep(reviewStep) : paths.admin.accountSolicitation;

  const stepEnteredAt = reviewStep ? review.stepTimestamps[reviewStep] : null;
  const stepCompletedAt = reviewStep ? review.stepCompletedAt[reviewStep] : null;
  const agingLevel = getAgingLevel(application.submittedAt);
  const agingColors = AGING_LEVEL_COLORS[agingLevel];
  // Same tone the Application List table's Status column uses for this step,
  // so the pill reads the same color whichever screen it's viewed from.
  const stepColors = TONE_COLORS[reviewStep ? STEP_TONE[reviewStep] : 'info'];

  return (
    <Stack spacing={2.5} sx={{ mb: 4 }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
        flexWrap="wrap"
      >
        <Link
          component={RouterLink}
          href={listHref}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            fontSize: 13.5,
            fontWeight: 600,
            color: '#5A6273',
            width: 'fit-content',
            '&:hover': { color: '#1C2A6E' },
          }}
        >
          <Iconify icon="eva:arrow-ios-back-fill" width={16} />
          Application List
        </Link>

        {application.submittedAt && (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Tooltip
              title={
                agingLevel === 'overdue'
                  ? `Overdue — submitted ${new Date(application.submittedAt).toLocaleString()}`
                  : agingLevel === 'warning'
                    ? `Aging — submitted ${new Date(application.submittedAt).toLocaleString()}`
                    : `Submitted ${new Date(application.submittedAt).toLocaleString()}`
              }
            >
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Iconify
                  icon={
                    agingLevel === 'overdue'
                      ? 'solar:danger-triangle-bold-duotone'
                      : 'solar:hourglass-bold-duotone'
                  }
                  width={14}
                  sx={{ color: agingColors.icon }}
                />
                <Typography
                  sx={{
                    fontSize: 12,
                    color: agingColors.text,
                    fontWeight: agingLevel === 'normal' ? 400 : 700,
                  }}
                >
                  In review for <strong>{formatAging(application.submittedAt)}</strong>
                </Typography>
              </Stack>
            </Tooltip>

            {stepEnteredAt && (
              <>
                <Box sx={{ width: 3, height: 3, borderRadius: '50%', bgcolor: '#D2D6E0' }} />
                <Typography sx={{ fontSize: 12, color: '#5A6273' }}>
                  Started: <strong>{formatStepStamp(stepEnteredAt)}</strong>
                </Typography>
                <Box sx={{ width: 3, height: 3, borderRadius: '50%', bgcolor: '#D2D6E0' }} />
                <Typography sx={{ fontSize: 12, color: '#5A6273' }}>
                  {stepCompletedAt ? (
                    <>
                      Completed: <strong>{formatStepStamp(stepCompletedAt)}</strong>
                    </>
                  ) : (
                    <>
                      In progress: <strong>{formatAging(stepEnteredAt)}</strong>
                    </>
                  )}
                </Typography>
              </>
            )}

            <Box
              sx={{
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: stepColors.text,
                bgcolor: stepColors.bg,
                borderRadius: '999px',
                px: 1.5,
                py: 0.6,
                whiteSpace: 'nowrap',
              }}
            >
              {step}
            </Box>
          </Stack>
        )}
      </Stack>

      {!hideApplicationCard && (
        <Box
        sx={{
          ...adminCardSx,
          p: 0,
          overflow: 'hidden',
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
          spacing={2}
          sx={{ p: { xs: 2, md: 2.5 } }}
        >
          {applicationSummaryStyle ? (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  flexShrink: 0,
                  borderRadius: '16px',
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: '#EEF1FE',
                }}
              >
                <Iconify icon="solar:clipboard-list-bold-duotone" width={27} sx={{ color: '#3448B0' }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={adminTypographySx.cardTitle}>
                  {signUpData.prefix ? `${signUpData.prefix} ` : ''}
                  {signUpData.firstName}{' '}
                  {signUpData.middleName ? `${signUpData.middleName} ` : ''}
                  {signUpData.lastName}
                  {signUpData.extensionName ? ` ${signUpData.extensionName}` : ''}
                </Typography>
                <Typography sx={{ ...adminTypographySx.denseSubtitle, wordBreak: 'break-word' }}>
                  {signUpData.email}{signUpData.mobile ? ` · +63 ${signUpData.mobile}` : ''}
                </Typography>
              </Box>
            </Stack>
          ) : (
            <Stack direction="row" spacing={1.75} alignItems="center">
            <Box
              sx={{
                width: 42,
                height: 42,
                flexShrink: 0,
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: '#EEF1FE',
              }}
            >
              <Iconify icon="solar:document-text-bold-duotone" width={20} sx={{ color: '#1C2A6E' }} />
            </Box>
            <Stack spacing={0.25}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#14172A' }}>
                  {signUpData.firstName} {signUpData.lastName}
                </Typography>
                {extraBadge}
              </Stack>
              <Typography sx={{ fontSize: 13, color: '#8891A6' }}>
                Loan No. {getLoanNumber(signUpData.email)} ·{' '}
                {application.loanType === 'business' ? 'Business Loan' : 'Personal Loan'}
              </Typography>
            </Stack>
            </Stack>
          )}

          <Stack direction="row" alignItems="center" spacing={2}>
            {application.assignedOfficer && (
              <Stack direction="row" spacing={0.75} alignItems="center">
                <Iconify icon="solar:user-id-bold-duotone" width={15} sx={{ color: '#8891A6' }} />
                <Typography sx={{ fontSize: 12.5, color: '#5A6273' }}>
                  Officer: <strong>{application.assignedOfficer}</strong>
                </Typography>
              </Stack>
            )}

            {applicationSummaryStyle && (
              <Box
                sx={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#3448B0',
                  bgcolor: '#EEF1FE',
                  borderRadius: '999px',
                  px: 1.75,
                  py: 0.75,
                  whiteSpace: 'nowrap',
                }}
              >
                App No. {getLoanNumber(signUpData.email)}
              </Box>
            )}
          </Stack>
        </Stack>
        </Box>
      )}
    </Stack>
  );
}
