'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import type { ReviewStep } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import type { PersonalInfo, FinancialInfo } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { FileThumbnail } from 'src/components/file-thumbnail';
import {
  ADMIN_THUMB_SIZE,
  AdminDocumentThumb,
  AdminNotice,
  AdminEditedChip,
  StatusBadge,
  FieldTable,
  FieldTableRow,
  adminCardSx,
  adminTypographySx,
  outlinedNavyButtonSx,
  formatAdminDate,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { OfficerNotesDialog } from './officer-notes-history';
import { useApplicationProfileStatus } from './application-profile/use-application-profile-status';
import { useProfileCorrections } from './application-profile/use-profile-corrections';
import type { ProfileCorrection } from './application-profile/use-profile-corrections';

// ----------------------------------------------------------------------

const THUMB_SIZE = ADMIN_THUMB_SIZE;

// Separate from AdminDocumentThumb (which assumes an image) since the business
// registration document can be a PDF — see CompactDropzone's
// `accept: { 'image/*': [], 'application/pdf': [] }` on Preliminary
// Application. FileThumbnail already handles the image-or-non-image case.
function BusinessDocumentPreview({ label, src }: { label: string; src: string | null }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="center">
      {src ? (
        <FileThumbnail
          file={src}
          sx={{ width: THUMB_SIZE, height: THUMB_SIZE, flexShrink: 0 }}
          slotProps={{ img: { borderRadius: '10px' } }}
        />
      ) : (
        <Stack
          alignItems="center"
          justifyContent="center"
          sx={{
            width: THUMB_SIZE,
            height: THUMB_SIZE,
            flexShrink: 0,
            borderRadius: '10px',
            border: '1.5px dashed #E1E4ED',
            bgcolor: '#FAFBFD',
          }}
        >
          <Iconify icon="solar:document-bold-duotone" width={30} sx={{ color: '#C7CCDA' }} />
        </Stack>
      )}
      <Stack spacing={0.25}>
        <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#14172A' }}>{label}</Typography>
        <Typography sx={{ fontSize: 11.5, color: src ? '#12B76A' : '#8891A6' }}>
          {src ? 'Provided' : 'Not provided'}
        </Typography>
      </Stack>
    </Stack>
  );
}

// Compact label-over-value chip used in the collapsible summary header —
// a bordered strip of these replaces the old fixed 6-column grid so long
// free-text values (e.g. Purpose) don't fight fixed column widths and the
// strip wraps cleanly at any width.
function FactChip({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Stack
      spacing={0.35}
      sx={{
        px: 1.75,
        py: 1,
        minWidth: 0,
        flex: '1 1 128px',
      }}
    >
      <Typography
        sx={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          color: '#9AA2B4',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
        title={label}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: 13.5,
          fontWeight: 700,
          color: '#14172A',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
        title={typeof value === 'string' ? value : undefined}
      >
        {value || '—'}
      </Typography>
    </Stack>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Typography
      sx={{
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: '#8891A6',
      }}
    >
      {children}
    </Typography>
  );
}

// Icon-headed sub-card used to group each section of the full (non-collapsible)
// Application details card, so a reviewer scanning a long sidebar can jump
// between "Applicant" / "Loan request" / "Personal & ID" etc. by shape and
// icon instead of reading through one continuous label/value scroll.
function DetailSection({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Stack spacing={1.25}>
      <Stack
        direction="row"
        spacing={1.25}
        alignItems="center"
        sx={{ px: 2, py: 1.25, borderRadius: '10px', bgcolor: '#EEF1FE' }}
      >
        <Iconify icon={icon} width={16} sx={{ color: '#1C2A6E' }} />
        <Typography
          sx={{
            fontSize: 12.5,
            fontWeight: 800,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: '#1C2A6E',
          }}
        >
          {title}
        </Typography>
      </Stack>
      {children}
    </Stack>
  );
}

// FieldTableRow takes up to 2 pairs per row (label-left/value-right,
// matching Initial Credit Checking Result's own Memorandum table) — a
// trailing odd field renders alone on its own full-width row.
function rowsOf2(pairs: [label: string, value: React.ReactNode][]) {
  const rows: [label: string, value: React.ReactNode][][] = [];
  for (let i = 0; i < pairs.length; i += 2) rows.push(pairs.slice(i, i + 2));
  return rows;
}

/**
 * "Personal & ID information" report section — shared by the Full
 * Application report and the Applicant Profile page, which passes its own
 * live-or-sample personalInfo rather than reading the registration context.
 */
// The submitted value stays; a correction made on the Application Profile
// is flagged with the Edited chip (tooltip: the new value, who, when).
function withCorrection(value: React.ReactNode, correction?: ProfileCorrection) {
  if (!correction) return value;
  const date = new Date(correction.at);
  const when = `${formatAdminDate(date, { time: true })}`;
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
      {value}
      <AdminEditedChip
        edit={correction}
        title={`Corrected on the Application Profile by ${correction.by} · ${when} → “${correction.to || '—'}”`}
      />
    </Box>
  );
}

export function PersonalIdDetailsSection({
  personalInfo,
  corrections = {},
}: {
  personalInfo: PersonalInfo;
  /** Application Profile corrections, by profile field key. */
  corrections?: Record<string, ProfileCorrection>;
}) {
  const personalPairsA: [string, React.ReactNode][] = [
    ['Birthday', withCorrection(personalInfo.birthday, corrections.birthday)],
    ['Gender', withCorrection(personalInfo.gender, corrections.gender)],
    ['Civil status', withCorrection(personalInfo.civilStatus, corrections['civil-status'])],
    ['ID type', withCorrection(personalInfo.idType, corrections['primary-id'])],
    ['ID number', withCorrection(personalInfo.idNumber, corrections['primary-id-no'])],
  ];
  const personalPairsB: [string, React.ReactNode][] = [
    ['Address', withCorrection(personalInfo.address, corrections['residential-address'])],
    ['Barangay', personalInfo.barangay],
    ['City', personalInfo.city],
    ['Province', personalInfo.province],
    ['Zip code', personalInfo.zipCode],
    ['TIN number', withCorrection(personalInfo.tinNumber, corrections.tin)],
    ['Referral source', withCorrection(personalInfo.referralSource, corrections.discovery)],
    ...(personalInfo.referralSource === 'Agent'
      ? ([['Agent code', personalInfo.agentCode]] as [string, React.ReactNode][])
      : []),
  ];

  return (
    <DetailSection icon="solar:user-id-bold-duotone" title="Personal & ID information">
      <FieldTable>
        {rowsOf2(personalPairsA).map((pairs, index) => (
          <FieldTableRow key={`a-${index}`} pairs={pairs} />
        ))}
        {rowsOf2(personalPairsB).map((pairs, index) => (
          <FieldTableRow key={`b-${index}`} pairs={pairs} />
        ))}
      </FieldTable>
    </DetailSection>
  );
}

/** "Uploaded documents" report section — shared like PersonalIdDetailsSection. */
export function UploadedDocumentsSection({
  personalInfo,
  financialInfo,
  selfiePhoto,
}: {
  personalInfo: PersonalInfo;
  financialInfo: FinancialInfo | null | undefined;
  selfiePhoto: string | null;
}) {
  return (
    <DetailSection icon="solar:gallery-bold-duotone" title="Uploaded documents">
      <Stack direction="row" flexWrap="wrap" sx={{ gap: 2 }}>
        <AdminDocumentThumb
          label={personalInfo.idFileBack ? 'Uploaded ID — Front' : 'Uploaded ID'}
          src={typeof personalInfo.idFile === 'string' ? personalInfo.idFile : null}
          placeholderIcon="solar:card-2-bold-duotone"
        />
        {!!personalInfo.idFileBack && (
          <AdminDocumentThumb
            label="Uploaded ID — Back"
            src={typeof personalInfo.idFileBack === 'string' ? personalInfo.idFileBack : null}
            placeholderIcon="solar:card-2-bold-duotone"
          />
        )}
        <AdminDocumentThumb
          label="Selfie with ID"
          src={selfiePhoto}
          placeholderIcon="solar:user-rounded-bold-duotone"
        />
        {financialInfo?.employmentStatus === 'Business Owner' && (
          <BusinessDocumentPreview
            label={financialInfo.businessType ? `${financialInfo.businessType} document` : 'Business document'}
            src={financialInfo.businessDocument ?? null}
          />
        )}
      </Stack>
    </DetailSection>
  );
}

/**
 * The borrower's full submission (Applicant, Loan request, Personal & ID
 * information, Spouse information, Uploaded documents) — shared between
 * ApplicationDetailsCard's inline expansion and the standalone Full
 * Application page reached via router navigation.
 */
export function ApplicationFullDetails() {
  const { signUpData, application } = useRegistration();
  const corrections = useProfileCorrections();

  if (!signUpData) return null;

  const { financialInfo, personalInfo, loanType } = application;
  const isBusinessLoan =
    loanType === 'business' || financialInfo?.employmentStatus === 'Business Owner';
  const loanTypeLabel = isBusinessLoan ? 'Business Loan' : 'Personal Loan';
  const fullName = `${signUpData.prefix ? `${signUpData.prefix} ` : ''}${signUpData.firstName}${signUpData.middleName ? ` ${signUpData.middleName}` : ''} ${signUpData.lastName}${signUpData.extensionName ? ` ${signUpData.extensionName}` : ''}`;
  const desiredAmount = financialInfo
    ? `₱${Number(financialInfo.desiredLoanAmount).toLocaleString()}`
    : '—';

  const applicantPairs: [string, React.ReactNode][] = [
    ['Full name', fullName],
    ['Email address', signUpData.email],
    ['Mobile number', signUpData.mobile ? `+63 ${signUpData.mobile}` : '—'],
  ];

  const loanRequestPairs: [string, React.ReactNode][] = [['Loan type', loanTypeLabel]];
  if (financialInfo) {
    loanRequestPairs.push(
      ['Desired loan amount', desiredAmount],
      ['Loan term', `${financialInfo.loanTermMonths} months`],
      ['Purpose of loan', financialInfo.loanPurpose],
      ['Employment status', financialInfo.employmentStatus],
      ['Gross Monthly Income', `₱${Number(financialInfo.monthlyIncome).toLocaleString()}`],
      ['Has collateral', financialInfo.hasCollateral === 'yes' ? 'Yes' : 'No']
    );
    if (financialInfo.employmentStatus === 'Business Owner') {
      loanRequestPairs.push(['Business type', financialInfo.businessType]);
    }
  }

  const spousePairs: [string, React.ReactNode][] = personalInfo
    ? [
        [
          'Name',
          `${personalInfo.spouseFirstName ?? ''}${personalInfo.spouseMiddleName ? ` ${personalInfo.spouseMiddleName}` : ''} ${personalInfo.spouseLastName ?? ''}${personalInfo.spouseExtensionName ? ` ${personalInfo.spouseExtensionName}` : ''}`.trim(),
        ],
        ['Birthday', personalInfo.spouseBirthday],
        ['Address', personalInfo.spouseAddress],
        ['Barangay', personalInfo.spouseBarangay],
        ['City', personalInfo.spouseCity],
        ['Province', personalInfo.spouseProvince],
        ['Zip code', personalInfo.spouseZipCode],
      ]
    : [];

  return (
    <Stack spacing={2}>
      <DetailSection icon="solar:user-bold-duotone" title="Applicant">
        <FieldTable>
          {rowsOf2(applicantPairs).map((pairs, index) => (
            <FieldTableRow key={index} pairs={pairs} />
          ))}
        </FieldTable>
      </DetailSection>

      <DetailSection icon="solar:document-text-bold-duotone" title="Loan request">
        <FieldTable>
          {rowsOf2(loanRequestPairs).map((pairs, index) => (
            <FieldTableRow key={index} pairs={pairs} />
          ))}
        </FieldTable>
      </DetailSection>

      {personalInfo && (
        <>
          <PersonalIdDetailsSection personalInfo={personalInfo} corrections={corrections} />

          {personalInfo.civilStatus === 'Married' && (
            <DetailSection icon="solar:heart-bold-duotone" title="Spouse information">
              <FieldTable>
                {rowsOf2(spousePairs).map((pairs, index) => (
                  <FieldTableRow key={index} pairs={pairs} />
                ))}
              </FieldTable>
            </DetailSection>
          )}

          <UploadedDocumentsSection
            personalInfo={personalInfo}
            financialInfo={financialInfo}
            selfiePhoto={application.selfiePhoto}
          />
        </>
      )}
    </Stack>
  );
}

const PIPELINE_ORDER: ReviewStep[] = [
  'creditChecking',
  'callReport',
  'requirementChecklist',
  'creditInvestigation',
  'appraisal',
  'financialEvaluation',
  'creditScoring',
  'creditApproval',
];

export function ApplicationDetailsCard({
  collapsible = false,
  showCreditCheckingResultAction = false,
  showCallReportAction = false,
  officerNotesProcess,
  profileStage,
  reports,
}: {
  /** Report pages to open beside "View full application" (a View reports menu) — e.g. Credit Approval's step reports. */
  reports?: { label: string; href: string; icon: string }[];
  collapsible?: boolean;
  showCreditCheckingResultAction?: boolean;
  showCallReportAction?: boolean;
  officerNotesProcess?: string;
  /** The step this card sits on — shows the Application Profile fields due by now. */
  profileStage?: ReviewStep;
}) {
  const { signUpData, application } = useRegistration();
  const profileStatus = useApplicationProfileStatus();
  const { review } = useAdmin();
  // "View full application", "Initial credit checking result", and "View
  // call report" each open their own dedicated page in a new tab (so the
  // reviewer doesn't lose their place on this page) rather than expanding
  // inline or opening a Dialog — see
  // paths.admin.fullApplication/callReportResult/creditCheckingResult.
  const [notesOpen, setNotesOpen] = useState(false);
  const [actionsAnchor, setActionsAnchor] = useState<HTMLElement | null>(null);
  const [reportsAnchor, setReportsAnchor] = useState<HTMLElement | null>(null);

  if (!signUpData) return null;

  const creditCheckingNotes = review.creditChecking.notes;
  // Fields due at this step or an earlier one.
  const dueNow = profileStage
    ? profileStatus.missing.filter(
        (item) => PIPELINE_ORDER.indexOf(item.stage) <= PIPELINE_ORDER.indexOf(profileStage)
      )
    : [];

  const { loanType, financialInfo, personalInfo } = application;

  // application.loanType stays null for every new sign-up (the primary flow
  // never collects a dedicated Loan Type step — see
  // docs/BORROWER_SIGNUP_FLOW.md's "Loan Type removed from the primary flow")
  // — so fall back to the Business Owner income-source signal instead of
  // always reading as "Personal Loan" regardless of what the borrower
  // actually told us.
  const isBusinessLoan =
    loanType === 'business' || financialInfo?.employmentStatus === 'Business Owner';
  const loanTypeLabel = isBusinessLoan ? 'Business Loan' : 'Personal Loan';
  const fullName = `${signUpData.prefix ? `${signUpData.prefix} ` : ''}${signUpData.firstName}${signUpData.middleName ? ` ${signUpData.middleName}` : ''} ${signUpData.lastName}${signUpData.extensionName ? ` ${signUpData.extensionName}` : ''}`;
  const applicationDate = application.submittedAt
    ? new Date(application.submittedAt).toLocaleDateString()
    : '—';
  const desiredAmount = financialInfo
    ? `₱${Number(financialInfo.desiredLoanAmount).toLocaleString()}`
    : '—';
  const applicationNumber = getLoanNumber(signUpData.email);
  const hasCreditCheckingAction = showCreditCheckingResultAction;
  const overflowOnly = showCreditCheckingResultAction && showCallReportAction;
  const handleViewCreditChecking = () => {
    setActionsAnchor(null);
    window.open(paths.admin.creditCheckingResult(encodeURIComponent(signUpData.email)), '_blank', 'noopener,noreferrer');
  };

  if (collapsible) {
    return (
      <>
        <Box sx={adminCardSx}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'flex-start' }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: '16px',
                bgcolor: '#EEF1FE',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Iconify
                icon="solar:clipboard-list-bold-duotone"
                width={25}
                sx={{ color: '#3448B0' }}
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {/* Links to the Applicant Profile, like the name in the
                  Account Solicitation table. */}
              <Typography
                component={RouterLink}
                href={paths.admin.applicantProfile(encodeURIComponent(signUpData.email))}
                sx={{
                  ...adminTypographySx.cardTitle,
                  textDecoration: 'none',
                  '&:hover': { color: '#1C2A6E', textDecoration: 'underline' },
                }}
              >
                {fullName}
              </Typography>
              <Typography sx={{ ...adminTypographySx.denseSubtitle, wordBreak: 'break-word' }}>
                {signUpData.email}{signUpData.mobile ? ` · +63 ${signUpData.mobile}` : ''}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ flexShrink: 0 }}>
              {application.assignedOfficer && (
                <Stack
                  direction="row"
                  spacing={0.75}
                  alignItems="center"
                  sx={{ flexShrink: 0, px: 1.25, py: 0.75, borderRadius: '10px', bgcolor: '#F5F6FA' }}
                >
                  <Iconify icon="solar:user-id-bold-duotone" width={15} sx={{ color: '#8891A6' }} />
                  <Typography sx={{ fontSize: 12.5, color: '#5A6273', whiteSpace: 'nowrap' }}>
                    Officer: <strong>{application.assignedOfficer}</strong>
                  </Typography>
                </Stack>
              )}
              <StatusBadge tone="info" label={`App No. ${applicationNumber}`} />
            </Stack>
          </Stack>

          <Stack
            direction="row"
            flexWrap="wrap"
            sx={{
              mt: 2.5,
              border: '1px solid #EEF0F5',
              borderRadius: '12px',
              bgcolor: '#FAFBFD',
              '& > div:not(:last-of-type)': { borderRight: { xs: 'none', sm: '1px solid #EEF0F5' } },
            }}
          >
            <FactChip label="Loan type" value={loanTypeLabel} />
            <FactChip label="Amount" value={desiredAmount} />
            <FactChip label="Term" value={financialInfo ? `${financialInfo.loanTermMonths} months` : '—'} />
            <FactChip label="Purpose" value={financialInfo?.loanPurpose} />
            <FactChip label="Gross monthly income" value={financialInfo ? `₱${Number(financialInfo.monthlyIncome).toLocaleString()}` : '—'} />
            <FactChip label="Date filed" value={applicationDate} />
          </Stack>

          <Divider sx={{ my: 2.5, borderColor: '#EEF0F5' }} />

          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ width: 1, minWidth: 0 }}>
            <Button
              variant="outlined"
              startIcon={<Iconify icon="solar:document-text-bold-duotone" width={18} />}
              onClick={() => window.open(paths.admin.fullApplication(encodeURIComponent(signUpData.email)), '_blank', 'noopener,noreferrer')}
              sx={{
                color: '#1C2A6E',
                borderColor: '#C7CEEA',
                borderRadius: '10px',
                px: 2.25,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' },
              }}
            >
              View full application
            </Button>
            {!!reports?.length && (
              <Button
                variant="outlined"
                startIcon={<Iconify icon="solar:documents-bold-duotone" width={18} />}
                endIcon={<Iconify icon="eva:arrow-ios-downward-fill" width={16} />}
                onClick={(event) => setReportsAnchor(event.currentTarget)}
                aria-haspopup="true"
                aria-expanded={reportsAnchor ? 'true' : undefined}
                sx={{
                  color: '#1C2A6E',
                  borderColor: '#C7CEEA',
                  borderRadius: '10px',
                  px: 2,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  fontSize: 13,
                  '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' },
                }}
              >
                View reports
              </Button>
            )}
            {hasCreditCheckingAction && (
              <Button
                variant="outlined"
                startIcon={<Iconify icon="solar:clipboard-check-bold-duotone" width={18} />}
                onClick={handleViewCreditChecking}
                sx={{ display: { xs: 'none', sm: overflowOnly ? 'inline-flex' : 'none', md: 'inline-flex' }, color: '#1C2A6E', borderColor: '#C7CEEA', borderRadius: '10px', px: { sm: 1.5, md: 2 }, whiteSpace: 'nowrap', fontSize: 13, '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' } }}
              >
                Initial credit checking result
              </Button>
            )}
            {showCallReportAction && (
              <Button
                variant="outlined"
                startIcon={<Iconify icon="solar:phone-calling-rounded-bold-duotone" width={18} />}
                onClick={() => window.open(paths.admin.callReportResult(encodeURIComponent(signUpData.email)), '_blank', 'noopener,noreferrer')}
                sx={{ display: { xs: 'none', md: overflowOnly ? 'none' : 'inline-flex', lg: 'inline-flex' }, color: '#1C2A6E', borderColor: '#C7CEEA', borderRadius: '10px', px: { md: 1.5, lg: 2 }, whiteSpace: 'nowrap', fontSize: 13, '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' } }}
              >
                View call report
              </Button>
            )}
            <Button
              variant="outlined"
              startIcon={<Iconify icon="solar:notes-bold-duotone" width={18} />}
              onClick={() => setNotesOpen(true)}
              sx={{ display: { xs: 'none', md: overflowOnly ? 'none' : 'inline-flex', lg: 'inline-flex' }, color: '#1C2A6E', borderColor: '#C7CEEA', borderRadius: '10px', px: { md: 1.5, lg: 2 }, whiteSpace: 'nowrap', fontSize: 13, '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' } }}
            >
              View all officer notes
            </Button>
            {(hasCreditCheckingAction || showCallReportAction || overflowOnly) && (
              <IconButton
                onClick={(event) => setActionsAnchor(event.currentTarget)}
                aria-label="More application actions"
                aria-controls={actionsAnchor ? 'application-actions-menu' : undefined}
                aria-haspopup="true"
                aria-expanded={actionsAnchor ? 'true' : undefined}
                sx={{
                  width: 40,
                  height: 40,
                  color: '#1C2A6E',
                  border: '1px solid #C7CEEA',
                  borderRadius: '10px',
                  display: { xs: 'inline-flex', md: overflowOnly ? 'inline-flex' : 'none', lg: 'none' },
                  flexShrink: 0,
                  '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' },
                }}
              >
                <Iconify icon="solar:menu-dots-bold-duotone" width={20} />
              </IconButton>
            )}
          </Stack>

          {/* Each report opens in a new tab, like View full application. */}
          <Menu
            anchorEl={reportsAnchor}
            open={Boolean(reportsAnchor)}
            onClose={() => setReportsAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
            slotProps={{ paper: { sx: { mt: 0.75, minWidth: 250, borderRadius: '10px' } } }}
          >
            {(reports ?? []).map((report) => (
              <MenuItem
                key={report.label}
                onClick={() => {
                  setReportsAnchor(null);
                  window.open(report.href, '_blank', 'noopener,noreferrer');
                }}
                sx={{ gap: 1.25, fontSize: 13.5 }}
              >
                <Iconify icon={report.icon} width={18} sx={{ color: '#1C2A6E' }} />
                {report.label}
              </MenuItem>
            ))}
          </Menu>

          <Menu
            id="application-actions-menu"
            anchorEl={actionsAnchor}
            open={Boolean(actionsAnchor)}
            onClose={() => setActionsAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{ paper: { sx: { mt: 0.75, minWidth: 250, borderRadius: '10px' } } }}
          >
            {hasCreditCheckingAction && (
              <MenuItem
                onClick={handleViewCreditChecking}
                sx={{ gap: 1.25, display: { xs: 'flex', sm: overflowOnly ? 'none' : 'flex', md: 'none' } }}
              >
                <Iconify icon="solar:clipboard-check-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
                Initial credit checking result
              </MenuItem>
            )}
            {showCallReportAction && (
              <MenuItem
                onClick={() => { setActionsAnchor(null); window.open(paths.admin.callReportResult(encodeURIComponent(signUpData.email)), '_blank', 'noopener,noreferrer'); }}
                sx={{ gap: 1.25, display: { xs: 'flex', md: overflowOnly ? 'flex' : 'none', lg: 'none' } }}
              >
                <Iconify icon="solar:phone-calling-rounded-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
                View call report
              </MenuItem>
            )}
            <MenuItem
              onClick={() => { setActionsAnchor(null); setNotesOpen(true); }}
              sx={{ gap: 1.25, display: { xs: 'flex', md: overflowOnly ? 'flex' : 'none', lg: 'none' } }}
            >
              <Iconify icon="solar:notes-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
              View all officer notes
            </MenuItem>
          </Menu>

          {/* Application Profile progress — a thin strip at the foot of the card, on every step. */}
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.75}
            sx={{
              mt: 2.5,
              mx: { xs: -2, md: -2.5 },
              mb: { xs: -2, md: -2.5 },
              px: { xs: 2, md: 2.5 },
              py: 1.25,
              borderTop: '1px solid #EEF0F5',
              bgcolor: '#FAFBFD',
              borderRadius: '0 0 16px 16px',
            }}
          >
            <Typography sx={{ fontSize: 12, color: '#8891A6', whiteSpace: 'nowrap' }}>
              Application Profile{' '}
              {profileStatus.missing.length ? (
                <>
                  <Box component="b" sx={{ color: '#3B4256' }}>
                    {profileStatus.percent}%
                  </Box>{' '}
                  · {profileStatus.missing.length} missing
                </>
              ) : (
                <Box component="b" sx={{ color: '#0C8A4F' }}>
                  Complete
                </Box>
              )}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={profileStatus.percent}
              sx={{
                flex: 1,
                minWidth: 60,
                height: 4,
                borderRadius: 999,
                bgcolor: '#EEF0F5',
                '& .MuiLinearProgress-bar': { bgcolor: profileStatus.missing.length ? '#1C2A6E' : '#12B76A' },
              }}
            />
            <Button
              size="small"
              onClick={() =>
                window.open(
                  paths.admin.applicationProfile(encodeURIComponent(signUpData.email), profileStatus.missing[0]?.tab),
                  '_blank',
                  'noopener,noreferrer'
                )
              }
              sx={{ minWidth: 0, p: 0, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
            >
              {profileStatus.missing.length ? 'Complete ›' : 'View ›'}
            </Button>
          </Stack>
        </Box>

        {/* The profile fields due by this step, while any are missing. */}
        {dueNow.length > 0 && (
          <AdminNotice
            tone="info"
            title="For this stage, add to the Application Profile"
            action={
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  window.open(
                    paths.admin.applicationProfile(encodeURIComponent(signUpData.email), dueNow[0].tab),
                    '_blank',
                    'noopener,noreferrer'
                  )
                }
                sx={{ ...outlinedNavyButtonSx, whiteSpace: 'nowrap' }}
              >
                Complete Profile
              </Button>
            }
          >
            {dueNow.map((item) => item.label).join(', ')}
          </AdminNotice>
        )}

        <OfficerNotesDialog
          open={notesOpen}
          onClose={() => setNotesOpen(false)}
          notes={creditCheckingNotes}
          process={officerNotesProcess}
        />
      </>
    );
  }

  return (
    <Box sx={adminCardSx}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2.5 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: '12px',
            bgcolor: '#EEF1FE',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <Iconify icon="solar:clipboard-list-bold-duotone" width={20} sx={{ color: '#3448B0' }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={adminTypographySx.cardTitle}>
            Application details
          </Typography>
          <Typography sx={adminTypographySx.denseSubtitle}>
            Everything the borrower submitted, for review before deciding.
          </Typography>
        </Box>
      </Stack>
      <ApplicationFullDetails />
    </Box>
  );
}
