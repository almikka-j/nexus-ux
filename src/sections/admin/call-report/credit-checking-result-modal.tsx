'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { useAdmin, createInitialReview } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import type {
  BureauFileKind,
  BureauReportFile,
  CmapCase,
  BapNfisRecord,
  CibiResult,
  CicContract,
  LoandexRecord,
  PgfcExposureRecord,
} from 'src/auth/admin-context';

import { Iconify } from 'src/components/iconify';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { AiRecommendationSummary } from 'src/components/admin-ui/ai-recommendation-summary';
import {
  FieldTable,
  FieldTableRow,
  formatSignOffDate,
  AdminReportSignOff,
  AiReviewBox,
  aiReviewTextSx,
  aiReviewLabelSx,
  AdminDecisionHistory,
} from 'src/components/admin-ui';

import { buildInitialCreditCheckingResult } from '../initial-credit-checking-risk';
import type { SampleApplicationEntry } from '../sample-applications';
import { deriveBureauFileSummary } from '../bureau-file-summary';
import {
  CmapCasesTable,
  BapNfisRecordsTable,
  CibiResultsTable,
  CicContractsTable,
  LoandexRecordsTable,
  PgfcExposureTable,
} from '../bureau-results-tables';

// ----------------------------------------------------------------------
// Entirely computed at render time from existing state — no new fields are
// stored on CreditChecking. Same "pure computation, never stored" pattern as
// the Initial Credit Checking AI review and the Call Report summary/ratios.
// Applicant only; no co-maker section (that concept doesn't exist elsewhere
// in this app yet).
//
// Opened from two places: Initial Credit Checking (decision is still
// 'pending' at that point — the officer hasn't clicked Approve/No yet) and
// Call Report (decision has already been made). Because of that, "cleared"
// can't be keyed off `decision === 'approved'` — it's keyed off the same
// risk level (`buildInitialCreditCheckingResult`) shown in the Initial
// Credit Checking AI review card, so the two screens never disagree.
//
// ----------------------------------------------------------------------

// A pill-style section header — a light-blue bar with an uppercase label —
// used for every section on this report (Memorandum, Client Information,
// Bureau Reports Result, AI Review, Prepared by) so they read as one
// consistent design.
function NumberedSectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <Stack
      direction="row"
      spacing={1.25}
      alignItems="center"
      sx={{ px: 2, py: 1.25, borderRadius: '10px', bgcolor: '#EEF1FE' }}
    >
      <Typography
        sx={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#1C2A6E' }}
      >
        {children}
      </Typography>
    </Stack>
  );
}

// FieldTable/FieldTableRow (the Memorandum/Client Information layout in
// the mockup — a shaded-label key-value table) now live in
// src/components/admin-ui/report-field.tsx, shared with other read-only
// "application details"-shaped views.

// Header (bureau name, status chip) matches the old BureauResultRow's — the
// status chip is labeled "AI: Clear"/"AI: Needs review" so each bureau card
// shows its own AI-derived verdict, not just the one combined AI Review
// section at the end of the report. The body then renders one block per
// uploaded file (each bureau can hold several) with that file's own name,
// upload date, and results table.
function BureauResultSection({
  title,
  kind,
  files,
  applicantName,
  needsReview,
  reviewNote,
  renderTable,
}: {
  title: string;
  kind: BureauFileKind;
  files: BureauReportFile[];
  applicantName: string;
  needsReview?: boolean;
  reviewNote?: string;
  renderTable: (file: BureauReportFile) => React.ReactNode;
}) {
  const hasFiles = files.length > 0;
  const tone = !hasFiles ? 'pending' : needsReview ? 'review' : 'clear';
  const toneStyle = {
    clear: { label: 'AI: Clear', bg: '#E7F8F0', color: '#0C8A4F', icon: 'solar:check-circle-bold' },
    review: { label: 'AI: Needs review', bg: '#FDE2DF', color: '#B32C22', icon: 'solar:danger-triangle-bold' },
    pending: { label: 'Not uploaded', bg: '#F5F6FA', color: '#667085', icon: 'solar:file-remove-bold' },
  }[tone];
  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <Stack
      spacing={1.25}
      sx={{ p: 1.5, borderRadius: '11px', bgcolor: '#F9FAFC', border: '1px solid #EEF0F5' }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{title}</Typography>
          <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>
            {hasFiles
              ? `${files.length} ${files.length === 1 ? 'file' : 'files'} uploaded`
              : 'No report uploaded'}
          </Typography>
        </Box>
        <Chip
          size="small"
          icon={<Iconify icon={toneStyle.icon} width={13} />}
          label={toneStyle.label}
          sx={{ bgcolor: toneStyle.bg, color: toneStyle.color, fontWeight: 700, fontSize: 11.5 }}
        />
      </Stack>
      {needsReview && reviewNote && (
        <Typography sx={{ fontSize: 13, color: '#B32C22', lineHeight: 1.55 }}>{reviewNote}</Typography>
      )}
      {files.map((file) => {
        // Same per-file "AI read" BureauFilePanel shows on the intake card
        // (bureau-reports-card.tsx) — deriveBureauFileSummary is a pure,
        // never-stored derivation computed from file.rows, so showing it
        // again here can't disagree with the card's own reading.
        const fileSummary = deriveBureauFileSummary(kind, file, applicantName);
        const riskStyle = {
          Low: { bg: '#E7F8F0', color: '#0C8A4F', icon: 'solar:check-circle-bold' },
          Moderate: { bg: '#EEF1FE', color: '#3448B0', icon: 'solar:info-circle-bold' },
          High: { bg: '#FDE2DF', color: '#B32C22', icon: 'solar:danger-triangle-bold' },
        }[fileSummary.riskLevel];
        return (
          <Stack key={file.id} spacing={0.75}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0, sm: 0.75 }}>
              <Typography noWrap sx={{ fontSize: 11.5, fontWeight: 700, color: '#5b6270', maxWidth: 260 }}>
                {file.fileName}
              </Typography>
              <Typography sx={{ fontSize: 11.5, color: '#8891A6', whiteSpace: 'nowrap' }}>
                · Uploaded {fmtDate(file.uploadedAt)}
              </Typography>
            </Stack>
            {renderTable(file)}

            <Box sx={{ mt: 1.25, p: 2.25, borderRadius: '14px', bgcolor: riskStyle.bg }}>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={1.5}
                sx={{ mb: 1.25 }}
              >
                <Typography
                  sx={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    letterSpacing: '0.03em',
                    textTransform: 'uppercase',
                    color: riskStyle.color,
                  }}
                >
                  Summary Report
                </Typography>
                <Stack
                  direction="row"
                  spacing={0.75}
                  alignItems="center"
                  sx={{ px: 1.5, py: 0.5, borderRadius: '999px', bgcolor: 'common.white', flexShrink: 0 }}
                >
                  <Iconify icon={riskStyle.icon} width={15} sx={{ color: riskStyle.color }} />
                  <Typography sx={{ fontSize: 12, fontWeight: 800, color: riskStyle.color, whiteSpace: 'nowrap' }}>
                    {fileSummary.riskLevel} risk
                  </Typography>
                </Stack>
              </Stack>

              <Typography sx={{ fontSize: 13.5, color: '#14172A', lineHeight: 1.65 }}>
                {fileSummary.summary}
              </Typography>

              <Divider sx={{ borderColor: riskStyle.color, opacity: 0.15, my: 1.75 }} />

              <Stack spacing={1.5}>
                {(
                  [
                    ['Recommendation', fileSummary.recommendation],
                    ['Document Match', fileSummary.documentMatch],
                  ] as const
                ).map(([label, value]) => (
                  <Box key={label}>
                    <Typography
                      sx={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        letterSpacing: '0.03em',
                        textTransform: 'uppercase',
                        color: riskStyle.color,
                        mb: 0.5,
                      }}
                    >
                      {label}
                    </Typography>
                    <Typography sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.6 }}>{value}</Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}

const NEGATIVE_SECTION_TITLES: Record<
  'cancelledCreditCards' | 'adverseClassifiedLoans' | 'closedCurrentAccounts',
  string
> = {
  cancelledCreditCards: 'Cancelled Credit Cards File',
  adverseClassifiedLoans: 'Adversely Classified Loan File',
  closedCurrentAccounts: 'Closed Current Account',
};

// The full Initial Credit Checking result body, no dialog chrome —
// rendered inline on the Initial Credit Checking page (so the officer
// reads it without opening a modal) and wrapped by
// CreditCheckingResultModal for Call Report / Application Details' own
// "View credit checking result" actions, same split as
// CallReportResultContent/CallReportResultModal.
// A sample application (listing row) has no review state of its own: its
// report is built from its registration, an empty review, and its recorded
// decisions (Sales Reject / Reconsideration).
const EMPTY_BUREAU_ROWS = {
  cmapCases: [],
  bapNfisRecords: [],
  cibiResults: [],
  cicContracts: [],
  loandexRecords: [],
  pgfcExposureRecords: [],
};

function sampleReview(sample: SampleApplicationEntry) {
  const review = createInitialReview();
  const history = sample.history ?? [];
  const lastReject = [...history].reverse().find((entry) => entry.kind === 'sales-reject');
  const reconsidered = history.some((entry) => entry.kind === 'reconsideration');
  return {
    ...review,
    creditChecking: {
      ...review.creditChecking,
      decision: lastReject && !reconsidered ? ('rejected' as const) : review.creditChecking.decision,
      decisionReason: lastReject?.remarks ?? '',
    },
    decisionHistory: history,
  };
}

// "{reason} — {remarks}" (the Sales Reject dialog's format) → its two parts.
function splitDecisionReason(value: string) {
  const index = value.indexOf(' — ');
  return index < 0
    ? { reason: value, remarks: '' }
    : { reason: value.slice(0, index), remarks: value.slice(index + 3) };
}

export function CreditCheckingResultContent({
  hideHeader,
  sample,
  showCallReportReject,
}: {
  hideHeader?: boolean;
  sample?: SampleApplicationEntry;
  /** Also show a Sales Reject / Decline from the Call Report (Reconsideration page). */
  showCallReportReject?: boolean;
} = {}) {
  const live = useRegistration();
  const admin = useAdmin();
  const { signUpData, application } = sample ? sample.registration : live;
  const review = sample ? sampleReview(sample) : admin.review;
  const bureauResultRows = sample ? EMPTY_BUREAU_ROWS : admin.bureauResultRows;
  const {
    creditChecking,
    negativeCreditReport,
    cibiForm,
    loandexFiles,
    cicFiles,
    cmapFiles,
    nfisBapFiles,
    pgfcExposureFiles,
  } = review;

  if (!signUpData) return null;

  const fullName = `${signUpData.firstName} ${signUpData.lastName}`;
  const applicationNo = getLoanNumber(signUpData.email);
  const generatedAt = review.stepTimestamps.creditChecking
    ? new Date(review.stepTimestamps.creditChecking)
    : null;
  const generatedLabel = generatedAt
    ? `${generatedAt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })} · ${generatedAt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
    : '—';
  const applicationDateLabel = application.submittedAt
    ? new Date(application.submittedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';

  const allBureauReportsUploaded =
    cibiForm.reportFiles.length > 0 &&
    loandexFiles.length > 0 &&
    cicFiles.length > 0 &&
    cmapFiles.length > 0 &&
    nfisBapFiles.length > 0 &&
    pgfcExposureFiles.length > 0;

  const creditCheckingResult = buildInitialCreditCheckingResult({
    cmapCases: bureauResultRows.cmapCases,
    bapNfisRecords: bureauResultRows.bapNfisRecords,
    cibiResults: bureauResultRows.cibiResults,
    cicContracts: bureauResultRows.cicContracts,
    loandexRecords: bureauResultRows.loandexRecords,
    pgfcExposureRecords: bureauResultRows.pgfcExposureRecords,
    allBureauReportsUploaded,
    desiredLoanAmount: application.financialInfo?.desiredLoanAmount ?? 0,
    monthlyIncome: application.financialInfo?.monthlyIncome ?? 0,
    employmentStatus: application.financialInfo?.employmentStatus ?? 'Unknown',
    bureauFindingStatus: creditChecking.bureauFindingStatus,
    bureauFindingBureau: creditChecking.bureauFindingBureau,
    bureauFindingReason: creditChecking.bureauFindingReason,
  });
  const { riskLevel } = creditCheckingResult;

  // Why it failed: the Sales Reject at Initial Credit Checking (or, on the
  // Reconsideration page, the Call Report's Sales Reject / Decline).
  const lastReject = [...review.decisionHistory].reverse().find((entry) => entry.kind === 'sales-reject');
  const rejectedAtCallReport =
    showCallReportReject && creditChecking.decision !== 'rejected' && !!review.callReport.decisionReason;
  // Kept on the report after a reconsideration too — the record of why it failed.
  const stillFailed = creditChecking.decision === 'rejected' || rejectedAtCallReport;
  const failure =
    stillFailed || lastReject
      ? {
          title: rejectedAtCallReport
            ? 'Sales Rejected at the Call Report'
            : 'Failed Initial Credit Checking — Sales Reject',
          ...splitDecisionReason(
            rejectedAtCallReport
              ? review.callReport.decisionReason
              : creditChecking.decisionReason || lastReject?.remarks || ''
          ),
          by: rejectedAtCallReport ? '' : lastReject?.by ?? '',
          at: rejectedAtCallReport ? null : lastReject?.at ?? null,
        }
      : null;

  const isCleared = riskLevel === 'low' && allBureauReportsUploaded;

  // Only when the simulated bureau review actually came back negative AND
  // the officer has submitted the manual report do we show real data here —
  // otherwise (clean, or negative-but-not-yet-submitted) this falls back to
  // the hardcoded all-clear content below, unchanged.
  const showNegativeReport =
    creditChecking.bureauFindingStatus === 'negative' && negativeCreditReport.submitted;
  const hasNegativeBureauFinding = creditChecking.bureauFindingStatus === 'negative';
  const negativeFindingBureau = creditChecking.bureauFindingBureau;
  const negativeFindingReason = creditChecking.bureauFindingReason;

  return (
    <Stack spacing={2.5}>
      {!hideHeader && (
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>
            Initial Credit Checking Result
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: 0.25 }}>
            Report generated {generatedLabel}
          </Typography>
        </Box>
      )}
      {failure && stillFailed && (
        <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ p: 2, borderRadius: '11px', bgcolor: '#FDE2DF' }}>
          <Iconify icon="solar:close-circle-bold" width={20} sx={{ color: '#B32C22', mt: 0.25 }} />
          <Stack spacing={0.25}>
            <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#B32C22' }}>{failure.title}</Typography>
            <Typography sx={{ fontSize: 13, color: '#7A1D17' }}>
              <b>Reason:</b> {failure.reason || '—'}
            </Typography>
            {failure.remarks && (
              <Typography sx={{ fontSize: 13, color: '#7A1D17' }}>
                <b>Remarks:</b> {failure.remarks}
              </Typography>
            )}
          </Stack>
        </Stack>
      )}
      {isCleared && creditChecking.decision !== 'rejected' && (
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="flex-start"
              sx={{ p: 2, borderRadius: '11px', bgcolor: '#E7F8F0' }}
            >
              <Iconify
                icon="solar:check-circle-bold"
                width={20}
                sx={{ color: '#0C8A4F', mt: 0.25 }}
              />
              <Stack spacing={0.25}>
                <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#0C8A4F' }}>
                  Cleared — no negative records
                </Typography>
                <Typography sx={{ fontSize: 13, color: '#0C8A4F' }}>
                  Recommending the loan application to proceed.
                </Typography>
              </Stack>
            </Stack>
          )}

          <Stack spacing={1.25}>
            <NumberedSectionHeader>Memorandum</NumberedSectionHeader>
            <FieldTable>
              <FieldTableRow
                pairs={[
                  ['To', 'Credit Committee'],
                  [
                    'Date',
                    generatedAt
                      ? generatedAt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
                      : '—',
                  ],
                ]}
              />
              <FieldTableRow
                pairs={[
                  ['Thru', application.assignedOfficer ?? '—'],
                  ['From', 'Credit and Collection Department'],
                ]}
              />
              <FieldTableRow pairs={[['Subject', `${fullName} — LOANDEX / BAP NFIS / CMAP / CIC`]]} />
            </FieldTable>
          </Stack>

          <Stack spacing={1.25}>
            <NumberedSectionHeader>Client Information</NumberedSectionHeader>
            <FieldTable>
              <FieldTableRow
                pairs={[
                  ['Application No.', applicationNo],
                  ['Client Name', fullName],
                ]}
              />
              <FieldTableRow
                pairs={[
                  ['Email Address', signUpData.email],
                  ['Contact Number', signUpData.mobile || '—'],
                ]}
              />
              <FieldTableRow pairs={[['Date of Application', applicationDateLabel]]} />
            </FieldTable>
          </Stack>

          <Stack spacing={1.25}>
            <NumberedSectionHeader>Bureau Reports Result</NumberedSectionHeader>
            <Typography sx={{ fontSize: 12.5, color: '#8891A6', lineHeight: 1.5 }}>
              Summary of the information extracted from each uploaded bureau report. Validate each
              finding against the source document before making a credit decision.
            </Typography>

            <Stack spacing={2}>
              <BureauResultSection
                title="CIBI"
                kind="cibi"
                files={cibiForm.reportFiles}
                applicantName={fullName}
                renderTable={(file) => <CibiResultsTable rows={file.rows as CibiResult[]} />}
              />
              <BureauResultSection
                title="LOANDEX"
                kind="loandex"
                files={loandexFiles}
                applicantName={fullName}
                renderTable={(file) => <LoandexRecordsTable rows={file.rows as LoandexRecord[]} />}
              />
              <BureauResultSection
                title="CIC"
                kind="cic"
                files={cicFiles}
                applicantName={fullName}
                renderTable={(file) => <CicContractsTable rows={file.rows as CicContract[]} />}
              />
              <BureauResultSection
                title="CMAP"
                kind="cmap"
                files={cmapFiles}
                applicantName={fullName}
                needsReview={hasNegativeBureauFinding && negativeFindingBureau === 'CMAP'}
                reviewNote={`Flagged: ${negativeFindingReason}. Requires officer validation.`}
                renderTable={(file) => <CmapCasesTable rows={file.rows as CmapCase[]} />}
              />
              <BureauResultSection
                title="NFIS / BAP"
                kind="nfisBap"
                files={nfisBapFiles}
                applicantName={fullName}
                needsReview={hasNegativeBureauFinding && negativeFindingBureau === 'NFIS'}
                reviewNote={`Flagged: ${negativeFindingReason}. Requires officer validation.`}
                renderTable={(file) => <BapNfisRecordsTable rows={file.rows as BapNfisRecord[]} />}
              />
              <BureauResultSection
                title="PGFC Existing Exposure"
                kind="pgfcExposure"
                files={pgfcExposureFiles}
                applicantName={fullName}
                renderTable={(file) => <PgfcExposureTable rows={file.rows as PgfcExposureRecord[]} />}
              />
            </Stack>

            {showNegativeReport && (
              <Stack spacing={1.25} sx={{ mt: 2, pt: 2, borderTop: '1px solid #EEF0F5' }}>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#B32C22' }}>
                  Consolidated finding for officer review
                </Typography>
                <Typography sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {negativeCreditReport.negativeRecordText}
                </Typography>
                {negativeCreditReport.accountFindings.map((entry) => (
                  <Typography key={entry.id} sx={{ fontSize: 13.5, color: '#3B4256' }}>
                    {entry.label} : {entry.findings}
                  </Typography>
                ))}
                {(['cancelledCreditCards', 'adverseClassifiedLoans', 'closedCurrentAccounts'] as const).map(
                  (listKey) => {
                    const entries = negativeCreditReport[listKey];
                    return entries.length === 0 ? (
                      <Typography
                        key={listKey}
                        sx={{ fontSize: 13.5, fontWeight: 700, textAlign: 'center', color: '#3B4256' }}
                      >
                        No {NEGATIVE_SECTION_TITLES[listKey]}
                      </Typography>
                    ) : (
                      entries.map((entry) => (
                        <Typography key={entry.id} sx={{ fontSize: 13.5, color: '#3B4256' }}>
                          {entry.label} : {entry.findings}
                        </Typography>
                      ))
                    );
                  }
                )}
              </Stack>
            )}
          </Stack>

          <Stack spacing={1.25}>
            <NumberedSectionHeader>AI Review, Summary &amp; Recommendation</NumberedSectionHeader>
            <Typography sx={{ fontSize: 12.5, color: '#8891A6', lineHeight: 1.5 }}>
              Based on the uploaded bureau reports and application details.
            </Typography>
            <AiRecommendationSummary result={creditCheckingResult} />
          </Stack>

          {failure && (
            <Stack spacing={1.25}>
              <NumberedSectionHeader>Reason for Failure</NumberedSectionHeader>
              {/* Same look as the AI Review blocks (AiReviewBox). */}
              <AiReviewBox title="Reason">
                <Typography sx={{ ...aiReviewTextSx, fontWeight: 700, color: '#14172A', mb: 1.5 }}>
                  {failure.reason || '—'}
                </Typography>
                <Divider sx={{ borderColor: '#EEF0F5', mb: 1.5 }} />
                <Typography sx={{ ...aiReviewLabelSx, mb: 0.75 }}>Remarks</Typography>
                <Typography sx={{ ...aiReviewTextSx, whiteSpace: 'pre-wrap', mb: 1.5 }}>{failure.remarks || '—'}</Typography>
                <Divider sx={{ borderColor: '#EEF0F5', mb: 1.25 }} />
                <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
                  Sales Rejected by <b>{failure.by || '—'}</b>
                  {failure.at ? ` · ${formatSignOffDate(failure.at)}` : ''}
                </Typography>
              </AiReviewBox>
            </Stack>
          )}

          {/* Only once it was reconsidered — while still Failed, the banner
              above carries the Sales Reject reason. */}
          {(review.decisionHistory.some((entry) => entry.kind !== 'sales-reject') ||
            (review.reconsideration.decision !== 'pending' && !!review.reconsideration.notes)) && (
            <Stack spacing={1.25}>
              <NumberedSectionHeader>Reconsideration</NumberedSectionHeader>
              <Typography sx={{ fontSize: 12.5, color: '#8891A6', lineHeight: 1.5 }}>
                The reconsideration remarks, with the supporting files.
              </Typography>
              {review.decisionHistory.some((entry) => entry.kind !== 'sales-reject') ? (
                <AdminDecisionHistory items={review.decisionHistory.filter((entry) => entry.kind !== 'sales-reject')} />
              ) : (
                // An older reconsideration kept only its notes.
                <AiReviewBox title="Remarks">{review.reconsideration.notes}</AiReviewBox>
              )}
            </Stack>
          )}

          {(!!creditChecking.justificationText.trim() || !!creditChecking.justificationDocument) && (
            <Box sx={{ p: 2.5, borderRadius: '14px', border: '1px solid #EEF0F5' }}>
              <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#14172A', mb: 1.5 }}>
                Remarks
              </Typography>
              <Stack
                spacing={1}
                sx={{ p: 1.75, borderRadius: '11px', bgcolor: '#FEF0D6' }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <Iconify icon="solar:shield-warning-bold" width={16} sx={{ color: '#B36A05' }} />
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#B36A05' }}>
                    Proceed with Justification
                  </Typography>
                </Stack>
                {!!creditChecking.justificationText.trim() && (
                  <Typography sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                    {creditChecking.justificationText}
                  </Typography>
                )}
                {creditChecking.justificationDocument && (
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    component="button"
                    onClick={() =>
                      window.open(
                        creditChecking.justificationDocument!.fileData,
                        '_blank',
                        'noopener,noreferrer'
                      )
                    }
                    sx={{
                      alignSelf: 'flex-start',
                      p: 0,
                      border: 'none',
                      bgcolor: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <Iconify icon="solar:paperclip-bold" width={15} sx={{ color: '#B36A05' }} />
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#B36A05', textDecoration: 'underline' }}>
                      {creditChecking.justificationDocument.fileName}
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </Box>
          )}

          <Divider sx={{ borderColor: '#EEF0F5' }} />

          <AdminReportSignOff
            entries={[
              {
                label: 'Prepared by',
                name: application.assignedOfficer ?? '—',
                meta: `Credit Officer · ${formatSignOffDate(review.stepTimestamps.creditChecking)}`,
                pending: !application.assignedOfficer,
              },
            ]}
          />
    </Stack>
  );
}

export function CreditCheckingResultModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>
            Initial Credit Checking Result
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Tooltip title="PDF export coming soon">
            <span>
              <IconButton disabled sx={{ border: '1px solid #E1E4ED', borderRadius: '10px', px: 1.5 }}>
                <Iconify icon="solar:file-download-bold" width={18} sx={{ color: '#8891A6' }} />
              </IconButton>
            </span>
          </Tooltip>
          <IconButton onClick={onClose} sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
            <Iconify icon="solar:close-circle-bold" width={18} sx={{ color: '#8891A6' }} />
          </IconButton>
        </Stack>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3 }}>
        <CreditCheckingResultContent hideHeader />
      </DialogContent>
    </Dialog>
  );
}
