'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Collapse from '@mui/material/Collapse';
import TableRow from '@mui/material/TableRow';
import ButtonBase from '@mui/material/ButtonBase';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { fCurrency } from 'src/utils/format-number';
import {
  adminCardSx,
  adminTypographySx,
  adminPageSx,
  ADMIN_CARD_STACK_SPACING,
  getAdminAvatarPalette,
  adminTableHeadRowSx,
  StatusBadge,
  AdminTableCard,
  adminTableBodyRowSx,
  AdminTableExpandableRow,
} from 'src/components/admin-ui';

import { SAMPLE_APPLICATIONS } from './sample-applications';
import { PersonalIdDetailsSection, UploadedDocumentsSection } from './application-details-card';
import { buildApplicationHistory } from './application-history';

import type { ReviewStep } from 'src/auth/admin-context';
import type { RegistrationState } from 'src/auth/registration-context';
import type { SemanticTone } from 'src/components/admin-ui';
import type { LoanRelease, ApplicationHistoryEntry } from './application-history';

// ----------------------------------------------------------------------
// Read-only borrower profile — "who is this person and what loans have
// they applied for" — reachable by clicking an applicant's name in the
// Application List / Account Solicitation table (see
// application-list-view.tsx's handleNameClick), for both the one live
// application this prototype tracks and any of the static sample rows used
// to fill out the list. Was sample-only (SampleApplicationView,
// sample-application-view.tsx) before being generalized to cover the live
// applicant too.
// ----------------------------------------------------------------------

const STEP_LABELS: Record<ReviewStep, string> = {
  creditChecking: 'Initial Credit Checking',
  reconsideration: 'Reconsideration',
  callReport: 'Call Report',
  requirementChecklist: 'Requirement Checklist',
  creditInvestigation: 'Credit Investigation',
  appraisal: 'Appraisal',
  financialEvaluation: 'Financial Evaluation',
  creditScoring: 'Credit Scoring',
};

const SAMPLE_CHIP = (
  <Chip
    size="small"
    label="Sample"
    sx={{
      height: 18,
      fontSize: 10,
      fontWeight: 700,
      bgcolor: '#F5F6FA',
      color: '#8891A6',
      '& .MuiChip-label': { px: 0.75 },
    }}
  />
);

function formatDate(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';
}

const RELEASE_TONE: Record<LoanRelease['status'], SemanticTone> = {
  Active: 'info',
  'Paid Off': 'success',
};

// One row per application; expanding a row lists the loan releases made
// under it (an approved application can be released in several tranches).
// Rows with nothing released yet are not expandable.
function ApplicationHistoryTable({ entries }: { entries: ApplicationHistoryEntry[] }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <AdminTableCard minWidth={720}>
      <TableHead>
        <TableRow sx={adminTableHeadRowSx}>
          <TableCell sx={{ width: 44 }} />
          <TableCell sx={{ width: '17%' }}>Application No.</TableCell>
          <TableCell sx={{ width: '27%' }}>Type &amp; Purpose</TableCell>
          <TableCell align="right" sx={{ width: '15%' }}>Approved</TableCell>
          <TableCell align="right" sx={{ width: '13%' }}>Releases</TableCell>
          <TableCell sx={{ width: '15%' }}>Status</TableCell>
          <TableCell align="right" sx={{ width: '13%' }}>Date Applied</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {entries.map((entry) => {
          const hasReleases = entry.releases.length > 0;
          const typeAndPurpose = `${entry.loanType === 'business' ? 'Business Loan' : 'Personal Loan'} · ${entry.purpose}`;
          return (
            <AdminTableExpandableRow
              key={entry.applicationNumber}
              colSpan={7}
              disabled={!hasReleases}
              expanded={!!expanded[entry.applicationNumber]}
              onToggle={() =>
                setExpanded((prev) => ({ ...prev, [entry.applicationNumber]: !prev[entry.applicationNumber] }))
              }
              cells={
                <>
                  <TableCell sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', fontVariantNumeric: 'tabular-nums' }}>
                    {entry.applicationNumber}
                  </TableCell>
                  <TableCell>
                    <Typography noWrap title={typeAndPurpose} sx={{ fontSize: 13, color: '#5A6273' }}>
                      {typeAndPurpose}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', fontVariantNumeric: 'tabular-nums' }}>
                    {entry.approvedAmount === null ? '—' : fCurrency(entry.approvedAmount)}
                  </TableCell>
                  <TableCell align="right" sx={{ fontSize: 13, color: '#5A6273' }}>
                    {hasReleases ? (
                      entry.releases.length
                    ) : (
                      <Typography component="span" sx={{ fontSize: 12, color: '#98A1B3' }}>
                        {entry.isCurrent ? 'No loan releases yet' : '—'}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge tone={entry.statusTone} label={entry.statusLabel} />
                  </TableCell>
                  <TableCell align="right" sx={{ fontSize: 12.5, color: '#8891A6', whiteSpace: 'nowrap' }}>
                    {formatDate(entry.appliedOn)}
                  </TableCell>
                </>
              }
              detail={
                <AdminTableCard>
                  <TableHead>
                    <TableRow sx={adminTableHeadRowSx}>
                      <TableCell>Release No.</TableCell>
                      <TableCell>Released On</TableCell>
                      <TableCell align="right">Amount</TableCell>
                      <TableCell>Term</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {entry.releases.map((release) => (
                      <TableRow key={release.releaseNumber} sx={adminTableBodyRowSx()}>
                        <TableCell sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', fontVariantNumeric: 'tabular-nums' }}>
                          {release.releaseNumber}
                        </TableCell>
                        <TableCell sx={{ fontSize: 13, color: '#5A6273' }}>{formatDate(release.releasedOn)}</TableCell>
                        <TableCell align="right" sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', fontVariantNumeric: 'tabular-nums' }}>
                          {fCurrency(release.amount)}
                        </TableCell>
                        <TableCell sx={{ fontSize: 13, color: '#5A6273' }}>{release.termMonths} months</TableCell>
                        <TableCell>
                          <StatusBadge tone={RELEASE_TONE[release.status]} label={release.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </AdminTableCard>
              }
            />
          );
        })}
      </TableBody>
    </AdminTableCard>
  );
}

type ApplicantProfileViewProps = {
  email: string;
};

export function ApplicantProfileView({ email }: ApplicantProfileViewProps) {
  const { signUpData: liveSignUpData, application: liveApplication } = useRegistration();
  const { review } = useAdmin();
  // Only the Personal & ID information / Uploaded documents sections
  // collapse — the avatar/name/contact header stays visible either way,
  // since that's the card's identity, not detail to hide.
  const [detailsExpanded, setDetailsExpanded] = useState(true);

  const isLive = liveSignUpData?.email === email;
  const sampleEntry = isLive
    ? undefined
    : SAMPLE_APPLICATIONS.find((item) => item.registration.signUpData?.email === email);

  const registration: RegistrationState | undefined = isLive
    ? { signUpData: liveSignUpData, verified: true, application: liveApplication } as RegistrationState
    : sampleEntry?.registration;

  if (!registration?.signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Typography sx={{ fontSize: 16, color: '#8891A6' }}>Application not found.</Typography>
      </Container>
    );
  }

  const { signUpData, application } = registration;
  const { loanType, financialInfo, personalInfo } = application;

  // Current step badge: for the live applicant, the most recently entered
  // step per review.stepTimestamps (accumulated in pipeline order as she
  // actually passes through screens — see ApplicationReviewHeader's
  // markStepEntered call); for a sample row, just its fixed parked step.
  const PIPELINE_STEP_ORDER: ReviewStep[] = [
    'creditChecking',
    'reconsideration',
    'callReport',
    'requirementChecklist',
    'creditInvestigation',
    'appraisal',
    'financialEvaluation',
  ];
  const enteredSteps = isLive ? PIPELINE_STEP_ORDER.filter((step) => review.stepTimestamps[step]) : [];
  const currentStep = isLive ? (enteredSteps[enteredSteps.length - 1] ?? 'creditChecking') : sampleEntry!.step;
  const avatarPalette = getAdminAvatarPalette(signUpData.email);

  // Application History: the current (real) application plus fabricated
  // past applications and their loan releases — see application-history.ts.
  const applicationHistory = buildApplicationHistory({
    email: signUpData.email,
    current: {
      loanType: loanType === 'business' ? 'business' : 'personal',
      purpose: financialInfo?.loanPurpose || '—',
      amount: financialInfo?.desiredLoanAmount ?? 0,
      appliedOn: application.submittedAt ?? null,
      stepLabel: STEP_LABELS[currentStep],
    },
  });

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={2.5} sx={{ mb: 4 }}>
        <Link
          component={RouterLink}
          href={paths.admin.accountSolicitation}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            fontSize: 13.5,
            fontWeight: 600,
            color: '#667085',
            width: 'fit-content',
            '&:hover': { color: '#1C2A6E' },
          }}
        >
          <Iconify icon="eva:arrow-ios-back-fill" width={16} />
          Application List
        </Link>

        {!isLive && (
          <Alert severity="info" icon={<Iconify icon="solar:info-circle-bold" width={20} />} sx={{ borderRadius: '12px' }}>
            This is a sample application for demo purposes — it isn&apos;t connected to a real
            review workflow, so there&apos;s nothing to approve or submit here.
          </Alert>
        )}
      </Stack>

      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <Box sx={adminCardSx}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            spacing={2.25}
            sx={{ mb: 3 }}
          >
            <Box
              sx={{
                width: 60,
                height: 60,
                flexShrink: 0,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: avatarPalette.bg,
                color: avatarPalette.text,
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              {signUpData.firstName?.[0]?.toUpperCase() ?? '?'}
            </Box>

            <Stack spacing={0.5} sx={{ minWidth: 0, flex: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={0.5}>
                <Typography sx={{ fontSize: 19, fontWeight: 800, color: '#14172A' }}>
                  {signUpData.firstName}
                  {signUpData.middleName ? ` ${signUpData.middleName}` : ''} {signUpData.lastName}
                  {signUpData.extensionName ? ` ${signUpData.extensionName}` : ''}
                </Typography>
                {!isLive && SAMPLE_CHIP}
              </Stack>
              <Stack direction="row" spacing={1.5} flexWrap="wrap" rowGap={0.5}>
                <Stack direction="row" spacing={0.6} alignItems="center">
                  <Iconify icon="solar:letter-bold" width={14} sx={{ color: '#8891A6' }} />
                  <Typography sx={{ fontSize: 13, color: '#5A6273' }}>{signUpData.email}</Typography>
                </Stack>
                {signUpData.mobile && (
                  <Stack direction="row" spacing={0.6} alignItems="center">
                    <Iconify icon="solar:phone-bold" width={14} sx={{ color: '#8891A6' }} />
                    <Typography sx={{ fontSize: 13, color: '#5A6273' }}>+63 {signUpData.mobile}</Typography>
                  </Stack>
                )}
              </Stack>
            </Stack>

            {personalInfo && (
              <ButtonBase
                onClick={() => setDetailsExpanded((prev) => !prev)}
                aria-label={detailsExpanded ? 'Collapse details' : 'Expand details'}
                sx={{
                  flexShrink: 0,
                  alignSelf: { xs: 'flex-end', sm: 'center' },
                  width: 32,
                  height: 32,
                  borderRadius: '8px',
                  color: '#8891A6',
                  '&:hover': { bgcolor: '#F5F6FA', color: '#1C2A6E' },
                }}
              >
                <Iconify
                  icon="eva:chevron-down-fill"
                  width={20}
                  sx={{
                    transition: 'transform 0.15s ease',
                    transform: detailsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)',
                  }}
                />
              </ButtonBase>
            )}
          </Stack>

          {personalInfo && (
            <Collapse in={detailsExpanded}>
              <Stack spacing={2}>
                <Divider sx={{ borderColor: '#EEF0F5' }} />

                <PersonalIdDetailsSection personalInfo={personalInfo} />

                <UploadedDocumentsSection
                  personalInfo={personalInfo}
                  financialInfo={financialInfo}
                  selfiePhoto={application.selfiePhoto}
                />
              </Stack>
            </Collapse>
          )}
        </Box>

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>
            Application history
          </Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>
            Every application this borrower has filed, with the loan releases under each.
          </Typography>

          <ApplicationHistoryTable entries={applicationHistory} />
        </Box>
      </Stack>
    </Container>
  );
}
