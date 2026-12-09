'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Checkbox from '@mui/material/Checkbox';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import MenuItem from '@mui/material/MenuItem';
import Container from '@mui/material/Container';
import Popover from '@mui/material/Popover';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ListItemText from '@mui/material/ListItemText';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';

import { useAdmin, paymentStatus } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  StatusBadge,
  STEP_TONE,
  AdminTypePill,
  AdminTableCard,
  adminPageSx,
  adminTableToolbarSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminTablePrimaryCell,
  formatAdminDate,
} from 'src/components/admin-ui';
import { AGING_LEVEL_COLORS, formatAging, getAgingLevel } from 'src/utils/format-aging';
import { getLoanNumber } from 'src/utils/get-loan-number';
import { fCurrency } from 'src/utils/format-number';

import { SAMPLE_APPLICATION } from './sample-application';
import { isFailedSample, useSampleApplications } from './sample-reconsiderations';
import { REVIEWS_APPROVAL_DECISION_COPY } from './reviews-approval/reviews-approval-state';
import type { SampleApplicationEntry } from './sample-applications';

import type { ReviewStep } from 'src/auth/admin-context';
import type { RegistrationState, FinancialInfo } from 'src/auth/registration-context';

// ----------------------------------------------------------------------

const STEP_ORDER: ReviewStep[] = [
  'creditChecking',
  'reconsideration',
  'callReport',
  'requirementChecklist',
  'creditInvestigation',
  'appraisal',
  'financialEvaluation',
  'creditScoring',
  'creditApproval',
  'presentation',
  'reviewsApproval',
  'legal',
];

const STEP_LABELS: Record<ReviewStep, string> = {
  creditChecking: 'Initial Credit Checking',
  reconsideration: 'Reconsideration',
  callReport: 'Call Report',
  requirementChecklist: 'Requirement Checklist',
  creditInvestigation: 'Credit Investigation',
  appraisal: 'Appraisal',
  financialEvaluation: 'Financial Evaluation',
  creditScoring: 'Credit Scoring',
  creditApproval: 'Credit Approval',
  presentation: 'Presentation',
  reviewsApproval: 'Reviews and Approval',
  legal: 'Legal',
};

// Account Solicitation groups these 3 forward-moving intake steps into one
// unfiltered list (replacing the old expandable "Application List" nav
// section's 3 separate sub-items) — an application shows once per step it's
// actually at, same as the per-step views, just not narrowed to just one.
const ACCOUNT_SOLICITATION_STEPS: ReviewStep[] = ['creditChecking', 'callReport', 'requirementChecklist'];

const OFFICER_ROSTER = ['Ramon Cruz', 'Bea Lopez', 'Ivan Tan', 'Grace Uy'];
const SAMPLE_ASSIGNMENTS_STORAGE_KEY = 'hhc-lms-sample-officer-assignments';

// The 7 base columns (Borrower, Loan size, Type, Date Applied, Officer,
// Status, Last activity) are always shown. MAX_TOTAL_COLUMNS is the hard
// cap on the whole table (base + optional together) — currently 8, so the
// "Add column" picker allows exactly 1 optional column (Loan term, Monthly
// income, etc.) on top of the 7 base ones.
const BASE_COLUMN_COUNT = 7;
const MAX_TOTAL_COLUMNS = 8;
const MAX_OPTIONAL_COLUMNS = MAX_TOTAL_COLUMNS - BASE_COLUMN_COUNT;

type OptionalColumnKey = 'loanTerm' | 'monthlyIncome' | 'loanPurpose' | 'collateral';

const OPTIONAL_COLUMNS: { key: OptionalColumnKey; label: string }[] = [
  { key: 'loanTerm', label: 'Loan term' },
  { key: 'monthlyIncome', label: 'Monthly income' },
  { key: 'loanPurpose', label: 'Loan purpose' },
  { key: 'collateral', label: 'Collateral' },
];

type ListRow = {
  key: string;
  isLive: boolean;
  registration: RegistrationState;
  step: ReviewStep;
  /** Only the row matching the application's actual current step is clickable. */
  isActionable: boolean;
  /** A sample row's own status (e.g. Failed Initial Credit Checking). */
  statusOverride?: SampleApplicationEntry['statusOverride'];
};

function renderOptionalColumnValue(
  columnKey: OptionalColumnKey,
  financialInfo: FinancialInfo | null
) {
  switch (columnKey) {
    case 'loanTerm':
      return financialInfo ? `${financialInfo.loanTermMonths} months` : '—';
    case 'monthlyIncome':
      return financialInfo ? fCurrency(financialInfo.monthlyIncome, { notation: 'compact', maximumFractionDigits: 1 }) : '—';
    case 'loanPurpose':
      return financialInfo?.loanPurpose || '—';
    case 'collateral':
      return financialInfo ? (financialInfo.hasCollateral === 'yes' ? 'Yes' : 'No') : '—';
    default:
      return '—';
  }
}

type ApplicationListViewProps = {
  /** Renders the unfiltered Account Solicitation list (Initial Credit
   * Checking + Call Report + Requirement Checklist together) instead of the
   * single-step ?step= filtered view. */
  accountSolicitation?: boolean;
};

export function ApplicationListView({ accountSolicitation = false }: ApplicationListViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signUpData, application, hydrated, loadSample, reset } = useRegistration();
  const { review, resetReview } = useAdmin();
  // A fee payment submitted from Fee Approvals and waiting in Payment Verification (2026-11-26)
  // — the live application's row shows "For Verification" beside its step.
  const feeForVerification =
    (review.creditInvestigation.ciFeeStatus === 'approved' && paymentStatus(review.creditInvestigation.ciFeePayment) === 'for-verification') ||
    review.appraisal.reportBundles.some(
      (bundle) => bundle.feeApprovalStatus === 'approved' && paymentStatus(bundle.feePayment) === 'for-verification'
    );
  const samples = useSampleApplications();
  // Sent back from the Call Report (Revise) — its Initial Credit Checking row says so.
  const forRevision = review.callReport.callReportApprovalStatus === 'for-revision';
  // Sales Rejected at Initial Credit Checking — its row says Failed until reconsidered.
  const failedCreditChecking = review.creditChecking.decision === 'rejected';
  const [sampleOfficerAssignments, setSampleOfficerAssignments] = useState<Record<string, string>>(
    () => {
      if (typeof window === 'undefined') return {};
      try {
        return JSON.parse(window.localStorage.getItem(SAMPLE_ASSIGNMENTS_STORAGE_KEY) ?? '{}');
      } catch {
        return {};
      }
    }
  );
  const [assignmentMenu, setAssignmentMenu] = useState<{
    anchorEl: HTMLElement;
    applicationKey: string;
  } | null>(null);
  const [officerSearch, setOfficerSearch] = useState('');

  // Table filter bar — pure client-side filtering over `filteredRows` below,
  // not persisted to the URL, so it resets to "All" on navigation/refresh
  // like the split-layout toggle in InitialCreditCheckingView.
  const [searchQuery, setSearchQuery] = useState('');
  // Filters by the same thing the Status column actually displays — the
  // application's stage (Initial Credit Checking / Call Report /
  // Requirement Checklist) — not the underlying decision, which no longer
  // shows anywhere in this table since Status was changed to show stage.
  const [statusFilter, setStatusFilter] = useState<'all' | 'for-verification' | ReviewStep>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'personal' | 'business'>('all');
  const [officerFilter, setOfficerFilter] = useState<string>('all');

  // "Add column" picker — capped at MAX_OPTIONAL_COLUMNS so the table never
  // exceeds MAX_TOTAL_COLUMNS columns total.
  // Defaults to Loan term shown, filling the table out to the full 8-column
  // display (7 base + 1 optional) rather than starting at 7 and requiring
  // the admin to open the Columns picker just to reach the max.
  const [visibleOptionalColumns, setVisibleOptionalColumns] = useState<OptionalColumnKey[]>(['loanTerm']);
  const [columnMenuAnchor, setColumnMenuAnchor] = useState<HTMLElement | null>(null);

  const toggleOptionalColumn = (key: OptionalColumnKey) => {
    setVisibleOptionalColumns((prev) => {
      if (prev.includes(key)) return prev.filter((column) => column !== key);
      if (prev.length >= MAX_OPTIONAL_COLUMNS) return prev;
      return [...prev, key];
    });
  };

  const hasApplication = !!signUpData && !!application.personalInfo;

  // Auto-load the sample "live" application once localStorage has hydrated,
  // if the session is still empty, so the list isn't empty by default. Gating
  // on `hydrated` avoids clobbering a real application that just hasn't loaded
  // from localStorage yet. Also re-fires whenever `hasApplication` flips
  // back to false (e.g. after "Clear Sample Data" calls `reset()`) — the
  // dependency array used to be just `[hydrated]`, which only ever fires once
  // on mount, so clearing the sample never actually reloaded a fresh one;
  // the list just sat empty until a manual navigate-away-and-back.
  useEffect(() => {
    if (hydrated && !hasApplication) {
      loadSample(SAMPLE_APPLICATION);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, hasApplication]);

  // The live application shows up on EVERY step's list, not just its current
  // one — so a step she's already passed (e.g. Initial Credit Checking, after
  // being approved into Call Report) still always has content instead of
  // going empty. Every one of her rows is clickable (isActionable: true),
  // regardless of step — the goal is letting an admin inspect her
  // application's state at any step at will, not gating access to only her
  // "true current" step.
  const liveRows: ListRow[] = hasApplication
    ? STEP_ORDER.map((step) => ({
        key: `${signUpData!.email}-${step}`,
        isLive: true,
        registration: { signUpData, verified: true, application } as RegistrationState,
        step,
        // The live application is always clickable on every step's row,
        // same as every other step in this pipeline — letting an admin
        // inspect/act on her application at any step at will, not gating
        // access behind completing an earlier step first.
        isActionable: true,
      }))
    : [];

  // Sample applications are never clickable — they're historical/demo
  // filler, not something an admin can actually act on.
  const sampleRows: ListRow[] = samples.map((entry) => ({
    key: entry.registration.signUpData!.email,
    isLive: false,
    registration: entry.registration,
    step: entry.step,
    isActionable: false,
    statusOverride: entry.statusOverride,
  }));

  const rows: ListRow[] = [...liveRows, ...sampleRows];

  // No `?step=` param means we're on the Initial Credit Checking landing view
  // (step 1) — that should filter to creditChecking, not show every step.
  // Not used in Account Solicitation mode, which shows all 3 of its steps
  // together instead of narrowing to one.
  const stepFilter: ReviewStep = (searchParams.get('step') as ReviewStep | null) ?? 'creditChecking';
  const stepsToShow = accountSolicitation ? ACCOUNT_SOLICITATION_STEPS : [stepFilter];
  // Live application always sorts first on every step's list (she's the
  // "real" one; samples are just filler), regardless of whether she's
  // actionable on this particular step.
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();

  const filteredRows = rows
    .filter((row) => stepsToShow.includes(row.step))
    .filter((row) => statusFilter === 'all' || (statusFilter === 'for-verification' ? row.isLive && feeForVerification : row.step === statusFilter))
    .filter((row) => typeFilter === 'all' || row.registration.application.loanType === typeFilter)
    .filter((row) => {
      if (officerFilter === 'all') return true;
      const officer = sampleOfficerAssignments[row.key] ?? row.registration.application.assignedOfficer;
      return officer === officerFilter;
    })
    .filter((row) => {
      if (!normalizedSearch) return true;
      const rowSignUp = row.registration.signUpData!;
      const officer = sampleOfficerAssignments[row.key] ?? row.registration.application.assignedOfficer ?? '';
      const haystack = [
        rowSignUp.firstName,
        rowSignUp.lastName,
        getLoanNumber(rowSignUp.email),
        officer,
      ]
        .join(' ')
        .toLocaleLowerCase();
      return haystack.includes(normalizedSearch);
    })
    .sort((a, b) => {
      const liveDiff = Number(b.isLive) - Number(a.isLive);
      if (liveDiff !== 0) return liveDiff;
      // Account Solicitation mixes 3 steps together — group by step
      // (in ACCOUNT_SOLICITATION_STEPS order) so rows don't interleave
      // randomly; single-step views only ever have one step present, so
      // this is a no-op there.
      return stepsToShow.indexOf(a.step) - stepsToShow.indexOf(b.step);
    });

  const pageTitle = accountSolicitation ? 'Account Solicitation' : STEP_LABELS[stepFilter];

  // Next.js `metadata` is static per-route and can't see this client-side query
  // param, so the browser tab title is kept in sync here instead of always
  // reading "Initial Credit Checking" regardless of which step is being viewed.
  useEffect(() => {
    document.title = `${pageTitle} | HHC LMS Admin`;
  }, [pageTitle]);

  const STEP_TO_PATH: Partial<Record<ReviewStep, (id: string) => string>> = {
    creditChecking: paths.admin.creditChecking,
    reconsideration: paths.admin.reconsideration,
    callReport: paths.admin.callReport,
    requirementChecklist: paths.admin.requirementChecklist,
    creditInvestigation: paths.admin.creditInvestigation,
    appraisal: paths.admin.appraisal,
    financialEvaluation: paths.admin.financialEvaluation,
    creditScoring: paths.admin.creditScoring,
    creditApproval: paths.admin.creditApproval,
    presentation: paths.admin.presentation,
    reviewsApproval: paths.admin.reviewsApproval,
    legal: paths.admin.legal,
  };

  const handleRowClick = (row: ListRow) => {
    // Sample rows have no working step page: one at Initial Credit Checking
    // opens its Initial Credit Checking report; the rest open the Applicant
    // Profile (details + Decision history).
    if (!row.isActionable) {
      const sampleId = encodeURIComponent(row.registration.signUpData!.email);
      const sample = samples.find((entry) => entry.registration.signUpData?.email === row.registration.signUpData!.email);
      router.push(
        sample && isFailedSample(sample)
          ? paths.admin.reconsideration(sampleId)
          : row.step === 'creditChecking'
            ? paths.admin.creditCheckingResult(sampleId)
            : paths.admin.applicantProfile(sampleId)
      );
      return;
    }
    // A Failed Initial Credit Checking opens its Reconsideration.
    if (row.step === 'creditChecking' && failedCreditChecking) {
      router.push(paths.admin.reconsideration(encodeURIComponent(row.registration.signUpData!.email)));
      return;
    }

    // Route to whichever step the live application is actually at — not
    // always Initial Credit Checking — so clicking its row from a Call
    // Report/Reconsideration/etc. filtered list opens the right screen.
    const id = encodeURIComponent(row.registration.signUpData!.email);
    const stepPath = STEP_TO_PATH[row.step];
    if (stepPath) router.push(stepPath(id));
  };

  // The applicant's name is its own click target — independent of the
  // row's own click-through (which goes to the current review step, and is
  // only wired up for live/actionable rows) — so a profile with the full
  // application history is reachable for every row, live or sample alike.
  const handleNameClick = (row: ListRow, event: React.MouseEvent) => {
    event.stopPropagation();
    router.push(paths.admin.applicantProfile(encodeURIComponent(row.registration.signUpData!.email)));
  };

  // The loan number opens the Application Profile (2026-11-26) — the live application's only:
  // the Application Profile page shows the live application.
  const handleLoanNumberClick = (row: ListRow, event: React.MouseEvent) => {
    event.stopPropagation();
    router.push(paths.admin.applicationProfile(encodeURIComponent(row.registration.signUpData!.email)));
  };

  const handleAssignSampleOfficer = (officer: string) => {
    if (!assignmentMenu) return;
    const nextAssignments = {
      ...sampleOfficerAssignments,
      [assignmentMenu.applicationKey]: officer,
    };
    setSampleOfficerAssignments(nextAssignments);
    window.localStorage.setItem(SAMPLE_ASSIGNMENTS_STORAGE_KEY, JSON.stringify(nextAssignments));
    setAssignmentMenu(null);
    setOfficerSearch('');
  };

  const filteredOfficerRoster = OFFICER_ROSTER.filter((officer) =>
    officer.toLocaleLowerCase().includes(officerSearch.trim().toLocaleLowerCase())
  );

  // Officer filter dropdown options — the fixed roster plus any officer
  // actually assigned on a row that isn't on that roster (e.g. the live
  // application's assignedOfficer, set elsewhere outside this sample-only
  // roster), so the filter can always find every officer that appears in
  // the table, not just the ones from OFFICER_ROSTER.
  const officerFilterOptions = Array.from(
    new Set([
      ...OFFICER_ROSTER,
      ...rows
        .map((row) => sampleOfficerAssignments[row.key] ?? row.registration.application.assignedOfficer)
        .filter((officer): officer is string => !!officer),
    ])
  ).sort();

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={4}>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
          <Box sx={{ px: 1 }}>
            <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
              {pageTitle}
            </Typography>
            <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
              {accountSolicitation
                ? 'Applications across Initial Credit Checking, Call Report, and Requirement Checklist.'
                : `Applications currently at ${pageTitle}.`}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {hasApplication && (
              <Button
                onClick={() => {
                  // Clearing the sample data used to only reset who the live
                  // applicant is (RegistrationContext) while leaving all of
                  // her review progress — CIBI form, bureau uploads, AI
                  // analysis, decisions, step timestamps — sitting in
                  // AdminContext untouched. That meant every screen kept
                  // showing old filled-in data from whatever was last tested,
                  // never actually resetting to a blank slate. Both must
                  // clear together.
                  reset();
                  resetReview();
                }}
                size="small"
                sx={{ color: 'text.disabled', flexShrink: 0 }}
              >
                Clear Sample Data
              </Button>
            )}
          </Stack>
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          flexWrap="wrap"
          rowGap={1}
          sx={adminTableToolbarSx}
        >
          <TextField
            size="small"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search borrower, loan officer…"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="solar:magnifer-bold-duotone" width={17} sx={{ color: '#8891A6' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              flex: { xs: 1, sm: 'initial' },
              minWidth: { sm: 260 },
              '& .MuiOutlinedInput-root': {
                height: 36,
                borderRadius: '10px',
                fontSize: 13.5,
                bgcolor: 'common.white',
                '& fieldset': { borderColor: '#E1E4ED' },
              },
            }}
          />

          <Box sx={{ width: '1px', height: 20, bgcolor: '#E1E4ED', mx: 0.25, display: { xs: 'none', sm: 'block' } }} />

          <Select
            size="small"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
            sx={{
              height: 36,
              borderRadius: '10px',
              fontSize: 13.5,
              bgcolor: 'common.white',
              minWidth: 148,
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#E1E4ED' },
            }}
          >
            <MenuItem value="all">Status: All</MenuItem>
            {stepsToShow.map((step) => (
              <MenuItem key={step} value={step}>
                {STEP_LABELS[step]}
              </MenuItem>
            ))}
            {/* A fee payment waiting in Payment Verification (2026-11-26). */}
            <MenuItem value="for-verification">For Verification</MenuItem>
          </Select>

          <Select
            size="small"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
            sx={{
              height: 36,
              borderRadius: '10px',
              fontSize: 13.5,
              bgcolor: 'common.white',
              minWidth: 148,
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#E1E4ED' },
            }}
          >
            <MenuItem value="all">Type: All types</MenuItem>
            <MenuItem value="personal">Personal Loan</MenuItem>
            <MenuItem value="business">Business Loan</MenuItem>
          </Select>

          <Select
            size="small"
            value={officerFilter}
            onChange={(event) => setOfficerFilter(event.target.value)}
            sx={{
              height: 36,
              borderRadius: '10px',
              fontSize: 13.5,
              bgcolor: 'common.white',
              minWidth: 168,
              '& .MuiOutlinedInput-notchedOutline': { borderColor: '#E1E4ED' },
            }}
          >
            <MenuItem value="all">Officer: All officers</MenuItem>
            {officerFilterOptions.map((officer) => (
              <MenuItem key={officer} value={officer}>
                {officer}
              </MenuItem>
            ))}
          </Select>

          <Button
            size="small"
            variant="outlined"
            onClick={(event) => setColumnMenuAnchor(event.currentTarget)}
            startIcon={<Iconify icon="solar:add-square-bold-duotone" width={16} />}
            sx={{
              ...outlinedNavyButtonSx,
              height: 36,
              borderRadius: '10px',
              px: 1.5,
              fontSize: 13,
              fontWeight: 700,
              flexShrink: 0,
              ml: { sm: 'auto' },
              bgcolor: 'common.white',
            }}
          >
            Columns
          </Button>

          <Popover
            open={Boolean(columnMenuAnchor)}
            anchorEl={columnMenuAnchor}
            onClose={() => setColumnMenuAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            slotProps={{ paper: { sx: { mt: 0.75, width: 240, borderRadius: '12px' } } }}
          >
            <Box sx={{ px: 1.5, pt: 1.25, pb: 0.5 }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#8891A6' }}>
                Table has {BASE_COLUMN_COUNT + visibleOptionalColumns.length} of {MAX_TOTAL_COLUMNS} columns
              </Typography>
            </Box>
            <Box sx={{ py: 0.5 }}>
              {OPTIONAL_COLUMNS.map((column) => {
                const checked = visibleOptionalColumns.includes(column.key);
                const disabled = !checked && visibleOptionalColumns.length >= MAX_OPTIONAL_COLUMNS;
                return (
                  <MenuItem
                    key={column.key}
                    onClick={() => !disabled && toggleOptionalColumn(column.key)}
                    disabled={disabled}
                    sx={{ mx: 0.75, px: 1, borderRadius: '8px', fontSize: 13.5 }}
                  >
                    <Checkbox checked={checked} disabled={disabled} size="small" sx={{ p: 0.5, mr: 0.5 }} />
                    <ListItemText primary={column.label} />
                  </MenuItem>
                );
              })}
            </Box>
          </Popover>
        </Stack>

        {filteredRows.length > 0 ? (
          <AdminTableCard minWidth={1180}>
              <TableHead>
                <TableRow sx={adminTableHeadRowSx}>
                  <TableCell sx={{ width: '19%' }}>Borrower</TableCell>
                  <TableCell align="right" sx={{ width: '9%' }}>Loan size</TableCell>
                  <TableCell sx={{ width: '9%' }}>Type</TableCell>
                  {visibleOptionalColumns.map((columnKey) => (
                    <TableCell key={columnKey} sx={{ width: '11%', whiteSpace: 'nowrap' }}>
                      {OPTIONAL_COLUMNS.find((column) => column.key === columnKey)?.label}
                    </TableCell>
                  ))}
                  <TableCell sx={{ width: '11%' }}>Date Applied</TableCell>
                  <TableCell sx={{ width: '15%' }}>Officer</TableCell>
                  <TableCell sx={{ width: '15%' }}>Status</TableCell>
                  <TableCell align="right" sx={{ width: '11%' }}>Last activity</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredRows.map((row) => {
                  const { signUpData: rowSignUp } = row.registration;
                  const rowApplication = row.registration.application;
                  const agingLevel = getAgingLevel(rowApplication.submittedAt);
                  const agingColors = AGING_LEVEL_COLORS[agingLevel];
                  const assignedOfficer =
                    sampleOfficerAssignments[row.key] ?? rowApplication.assignedOfficer;
                  const fullName = `${rowSignUp!.firstName} ${rowSignUp!.lastName}`;

                  return (
                    <TableRow
                      key={row.key}
                      hover
                      onClick={() => handleRowClick(row)}
                      sx={adminTableBodyRowSx({ clickable: true })}
                    >
                      <TableCell>
                        <AdminTablePrimaryCell
                          seed={rowSignUp!.email}
                          title={fullName}
                          subtitle={getLoanNumber(rowSignUp!.email)}
                          onTitleClick={(event) => handleNameClick(row, event)}
                          onSubtitleClick={row.isLive ? (event) => handleLoanNumberClick(row, event) : undefined}
                          badge={
                            !row.isLive && (
                              <Box
                                sx={{
                                  px: 0.75,
                                  py: 0.1,
                                  borderRadius: '5px',
                                  bgcolor: '#F5F6FA',
                                  color: '#8891A6',
                                  fontSize: 9.5,
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.04em',
                                  flexShrink: 0,
                                }}
                              >
                                Sample
                              </Box>
                            )
                          }
                        />
                      </TableCell>

                      <TableCell align="right">
                        <Typography
                          sx={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: '#14172A',
                            whiteSpace: 'nowrap',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {fCurrency(rowApplication.financialInfo?.desiredLoanAmount ?? 0, {
                            notation: 'compact',
                            maximumFractionDigits: 1,
                          })}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <AdminTypePill
                          label={rowApplication.loanType === 'business' ? 'Business' : 'Personal'}
                        />
                      </TableCell>

                      {visibleOptionalColumns.map((columnKey) => (
                        <TableCell key={columnKey}>
                          <Typography sx={{ fontSize: 12.5, color: '#5A6273', whiteSpace: 'nowrap' }}>
                            {renderOptionalColumnValue(columnKey, rowApplication.financialInfo)}
                          </Typography>
                        </TableCell>
                      ))}

                      <TableCell>
                        <Typography
                          sx={{
                            fontSize: 12.5,
                            color: '#5A6273',
                            whiteSpace: 'nowrap',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {rowApplication.submittedAt
                            ? formatAdminDate(rowApplication.submittedAt)
                            : '—'}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Box
                          component="button"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setOfficerSearch('');
                            setAssignmentMenu({
                              anchorEl: event.currentTarget,
                              applicationKey: row.key,
                            });
                          }}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 0.75,
                            width: '100%',
                            minHeight: 30,
                            pl: 1,
                            pr: 0.75,
                            py: 0.25,
                            border: '1px solid #E4E7EF',
                            borderRadius: '7px',
                            bgcolor: 'common.white',
                            cursor: 'pointer',
                            font: 'inherit',
                            textAlign: 'left',
                            transition: 'border-color 0.12s ease',
                            '&:hover': { borderColor: '#C7CEEA' },
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              fontSize: 12.5,
                              fontWeight: 600,
                              color: assignedOfficer ? '#14172A' : '#8891A6',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {assignedOfficer || 'Assign officer'}
                          </Box>
                          <Iconify
                            icon="eva:chevron-down-fill"
                            width={14}
                            sx={{ color: '#8891A6', flexShrink: 0 }}
                          />
                        </Box>
                      </TableCell>

                      <TableCell>
                        {row.isLive && row.step === 'creditChecking' && failedCreditChecking && review.reconsideration.decision === 'rejected' ? (
                          <StatusBadge tone="error" label="Rejected on Reconsideration" dot />
                        ) : row.isLive && row.step === 'creditChecking' && failedCreditChecking ? (
                          <StatusBadge tone="error" label="Failed Initial Credit Checking" dot />
                        ) : row.isLive && row.step === 'creditChecking' && forRevision ? (
                          <StatusBadge tone="error" label="For Revision" dot />
                        ) : row.isLive && row.step === 'reviewsApproval' && (review.reviewsApproval.decision === 'not-availed' || review.reviewsApproval.decision === 'declined') ? (
                          // Reviews and Approval's endings (docs/218, 2026-12-10).
                          <StatusBadge
                            tone={REVIEWS_APPROVAL_DECISION_COPY[review.reviewsApproval.decision].tone}
                            label={REVIEWS_APPROVAL_DECISION_COPY[review.reviewsApproval.decision].label}
                            dot
                          />
                        ) : row.statusOverride ? (
                          <StatusBadge tone={row.statusOverride.tone} label={row.statusOverride.label} dot />
                        ) : (
                          <StatusBadge tone={STEP_TONE[row.step]} label={STEP_LABELS[row.step]} dot />
                        )}
                        {row.isLive && feeForVerification && (
                          <Box sx={{ mt: 0.5 }}>
                            <StatusBadge tone="info" label="For Verification" />
                          </Box>
                        )}
                      </TableCell>

                      <TableCell align="right">
                        <Stack direction="row" spacing={2} alignItems="center" justifyContent="flex-end">
                          {rowApplication.submittedAt ? (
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
                                  fontSize: 12.5,
                                  color: agingColors.text,
                                  fontWeight: agingLevel === 'normal' ? 400 : 700,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {formatAging(rowApplication.submittedAt)}
                              </Typography>
                            </Stack>
                          ) : (
                            <Box sx={{ width: 14 }} />
                          )}
                          <Box sx={{ width: 20 }}>
                            <Iconify icon="eva:arrow-ios-forward-fill" width={20} sx={{ color: '#8891A6' }} />
                          </Box>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
          </AdminTableCard>
        ) : (
          <AdminTableEmptyState
            icon="solar:inbox-line-bold-duotone"
            title="No applications yet"
            description={
              accountSolicitation
                ? 'No applications are currently in Account Solicitation.'
                : `No applications are currently at ${pageTitle}.`
            }
          />
        )}

        <Popover
          anchorEl={assignmentMenu?.anchorEl ?? null}
          open={Boolean(assignmentMenu)}
          onClose={() => {
            setAssignmentMenu(null);
            setOfficerSearch('');
          }}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          slotProps={{ paper: { sx: { mt: 0.75, width: 280, borderRadius: '12px', overflow: 'hidden' } } }}
        >
          <Box sx={{ p: 1.5, borderBottom: '1px solid #EEF0F5' }}>
            <TextField
              autoFocus
              fullWidth
              size="small"
              value={officerSearch}
              onChange={(event) => setOfficerSearch(event.target.value)}
              placeholder="Search officer"
              inputProps={{ 'aria-label': 'Search officers' }}
              InputProps={{
                startAdornment: (
                  <Iconify
                    icon="solar:magnifer-bold-duotone"
                    width={17}
                    sx={{ color: '#8891A6', mr: 1 }}
                  />
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13.5 } }}
            />
          </Box>
          <Box sx={{ py: 0.75, maxHeight: 240, overflowY: 'auto' }}>
            {filteredOfficerRoster.length > 0 ? (
              filteredOfficerRoster.map((officer) => (
                <MenuItem
                  key={officer}
                  onClick={() => handleAssignSampleOfficer(officer)}
                  sx={{ mx: 0.75, px: 1.25, borderRadius: '8px', fontSize: 13.5 }}
                >
                  <Iconify
                    icon="solar:user-rounded-bold-duotone"
                    width={17}
                    sx={{ color: '#8891A6', mr: 1.25 }}
                  />
                  {officer}
                </MenuItem>
              ))
            ) : (
              <Stack alignItems="center" spacing={0.75} sx={{ px: 2, py: 3 }}>
                <Iconify icon="solar:user-cross-rounded-bold-duotone" width={22} sx={{ color: '#B0B6C3' }} />
                <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>
                  No officers found
                </Typography>
              </Stack>
            )}
          </Box>
        </Popover>
      </Stack>
    </Container>
  );
}
