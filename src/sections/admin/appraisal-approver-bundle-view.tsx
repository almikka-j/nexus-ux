'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin, getBundleUploadedAt } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  StatusBadge,
  type SemanticTone,
  adminTypographySx,
  adminPageSx,
  AdminFactChip,
  AdminFactChipRow,
  AdminDecisionCard,
  AdminNotice,
  AdminTableEmptyState,
} from 'src/components/admin-ui';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { getLoanNumber } from 'src/utils/get-loan-number';
import { getAppraisalNumber } from 'src/utils/get-appraisal-number';

import { AppraisalReportView } from './appraisal/appraisal-report-view';
import { useReportApprovalSamples } from './report-approval-samples';

// ----------------------------------------------------------------------
// Detail page for the Head/Approver — reached by clicking the Appraisal
// row on the merged "Report Approvals" list (report-approvals-view.tsx),
// at paths.admin.reportApprovalsDetail('appraisal'). Same as the Fee
// Approval detail page this mirrors (appraisal-fee-approval-bundle-view.tsx),
// the head approval decision is still batch-level
// (Appraisal.headApprovalStatus, not a per-bundle status), and there's no
// real multi-application backend in this prototype, so there's exactly
// one live appraisal to show per session. Rendered by the
// `/admin/report-approvals/[kind]` route; this component ignores the
// `kind` param and reads review.appraisal directly.
//
// Header card matches the same summary-card shape every other detail page
// here uses — a 42px icon-avatar + applicant name as the title (15px/800)
// + "App No. … · email" subtitle, a StatusBadge top-right, then a
// bordered/tinted FactChip strip for Properties, Appraiser, and Requested
// On (getBundleUploadedAt(bundle) from the LAST bundle to submit — same idea
// as feeSubmittedAt on the Fee Approval detail page, just derived from the
// per-bundle report timestamps since there's no separate batch-level
// "submitted" stamp for reports the way there is for fees).
//
// Below the header, this is where the Fee Approval detail page and this
// one diverge in CONTENT: the Head Approver's whole job is reviewing the
// actual Appraisal Report the appraiser submitted, not a fee breakdown —
// so every bundle in the request renders its own full report via
// AppraisalReportView, the exact same read-only summary component the
// Appraisal Officer's own "View Report" dialog uses
// (appraisal-report-view.tsx). This deliberately is NOT
// AppraiserAssignmentCard (the Appraiser's own editable form) — an earlier
// version of this page reused that component directly since it already
// locks itself read-only once a report is submitted, but a *disabled form*
// reads as broken/uploader-shaped on a review page (bare TextFields with no
// section styling, a "Choose a photo" dropzone shell around a photo instead
// of an actual photo view) rather than matching this app's own read-only
// summary conventions. AppraisalReportView already solves exactly this —
// label/value Field pairs grouped under SectionLabel headings with
// Dividers between them, and each land title's Collateral Photo rendering
// as a real, properly-sized photo block, not a disabled dropzone control.
//
// STRUCTURALLY though, this follows the exact same "one outer card holds
// the content plus the decision" shape appraisal-fee-approval-bundle-view.tsx
// uses for its own "Appraisal Fee Details" card: a titled adminCardSx box
// wraps every bundle's report AND the Approve/Decline actions together,
// so the decision reads as attached to what's being decided on, not a
// separate floating card underneath. (An earlier version put each
// AppraisalReportView in its own standalone card, then Approve/Decline in
// a further separate plain card below with generic filler copy — visually
// disconnected from the fee page's own single-card pattern; this was
// rebuilt to match it exactly instead.)
//
// The "Your Decision" card's own internal layout matches
// requirement-checklist-view.tsx's "Ready to endorse?" card: title
// (`mb: 0.5`) → one subtitle whose text changes by state (`mb: 2.5`) →
// the action button(s) directly below, no extra margin needed since the
// subtitle's own bottom margin already provides the gap. An earlier
// version instead branched into two structurally different layouts —
// title+subtitle+buttons while pending, then a completely different
// icon+message row once decided — which read as an inconsistent, bolted-
// together card rather than one flat shape whose content just updates in
// place; this was flattened to always render the same title/subtitle/
// button structure, with the subtitle text and the Approve button's own
// label/disabled state changing instead of the whole layout swapping.
// Decline only renders while still pending (nothing to decline once a
// decision has been made). Approve reuses the exact same
// setAppraisal({ headApprovalStatus }) call head-approval-card.tsx makes;
// Decline resets headApprovalStatus back to 'pending' and calls
// clearAllAppraisalBundleReports() — applying to the whole appraisal at
// once, not just one property's report, same as before.
// ----------------------------------------------------------------------

const HEAD_APPROVAL_STATUS_COPY: Record<'pending' | 'approved' | 'declined', { label: string; tone: SemanticTone }> = {
  pending: { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  declined: { label: 'Declined', tone: 'error' },
};


export function AppraisalApproverBundleView() {
  // Open filled in and waiting on a decision (sample data).
  useReportApprovalSamples('appraisal');

  const { signUpData, application } = useRegistration();
  const { review, setAppraisal, clearAllAppraisalBundleReports } = useAdmin();
  const { appraisalGroups } = review.requirementChecklist;
  const { headApprovalStatus, headApprovalDeclineReason, reportBundles } = review.appraisal;

  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [justApproved, setJustApproved] = useState(false);

  if (!signUpData || reportBundles.length === 0) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <AdminTableEmptyState
          icon="solar:clipboard-check-bold-duotone"
          title="Appraisal not found"
          description="This appraisal isn't in your current session."
          action={
            <Button component={RouterLink} href={paths.admin.reportApprovals} variant="outlined">
              Back to Report Approvals
            </Button>
          }
        />
      </Container>
    );
  }

  const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;
  const appraiserName =
    reportBundles.map((bundle) => bundle.appraiserName).filter(Boolean).join(', ') || 'No appraiser assigned';
  const propertyCount = reportBundles.reduce((sum, bundle) => sum + bundle.tctGroupIds.length, 0);
  // Every pledged property's report must be in before the Head Approver
  // can decide; until then each missing bundle shows a notice instead.
  const allReportsSubmitted = reportBundles.every((bundle) => !!getBundleUploadedAt(bundle));
  const appraisalNumbers = reportBundles.map((bundle) => getAppraisalNumber(bundle.tctGroupIds)).join(', ');
  const latestReportSubmittedAt = reportBundles
    .map((bundle) => getBundleUploadedAt(bundle))
    .filter((value): value is string => !!value)
    .sort()
    .pop();

  const copy = HEAD_APPROVAL_STATUS_COPY[headApprovalStatus];
  const isPending = headApprovalStatus === 'pending';
  const canDecide = isPending && allReportsSubmitted && !justApproved;

  const approve = () => {
    setAppraisal({ headApprovalStatus: 'approved' });
    setJustApproved(true);
  };

  const closeDecline = () => {
    setDeclineOpen(false);
    setDeclineReason('');
  };

  const confirmDecline = () => {
    if (!declineReason.trim()) return;
    setAppraisal({ headApprovalStatus: 'pending', headApprovalDeclineReason: declineReason.trim() });
    clearAllAppraisalBundleReports();
    setDeclineOpen(false);
    setDeclineReason('');
  };

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={3}>
        <Box>
          <Button
            component={RouterLink}
            href={paths.admin.reportApprovals}
            startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
            sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
          >
            Back to Report Approvals
          </Button>
        </Box>

        <Box sx={adminCardSx}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            justifyContent="space-between"
            spacing={1}
          >
            <Stack direction="row" spacing={1.75} alignItems="center">
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  flexShrink: 0,
                  borderRadius: '11px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: '#EEF1FE',
                }}
              >
                <Iconify icon="solar:clipboard-check-bold-duotone" width={20} sx={{ color: '#1C2A6E' }} />
              </Box>
              <Box>
                <Typography sx={adminTypographySx.cardTitle}>
                  {applicantName}
                </Typography>
                <Typography sx={adminTypographySx.denseSubtitle}>
                  App No. {getLoanNumber(signUpData.email)} · {signUpData.email}
                </Typography>
              </Box>
            </Stack>
            <StatusBadge tone={copy.tone} label={copy.label} />
          </Stack>

          <Box sx={{ mt: 2 }}>
            <AdminFactChipRow>
              <AdminFactChip label="Appraisal No." value={appraisalNumbers} />
              <AdminFactChip label="Properties" value={String(propertyCount)} />
              <AdminFactChip label="Appraiser" value={appraiserName} />
              <AdminFactChip label="Requested By" value={application.assignedOfficer ?? '—'} />
              <AdminFactChip
                label="Submitted On"
                value={latestReportSubmittedAt ? new Date(latestReportSubmittedAt).toLocaleDateString() : '—'}
              />
            </AdminFactChipRow>
          </Box>

        </Box>

        {reportBundles.map((bundle) => {
          const bundleTctNumbers = appraisalGroups
            .filter((group) => bundle.tctGroupIds.includes(group.id))
            .map((group) => group.tctNumber);
          return (
            <Box key={bundle.id} sx={adminCardSx}>
              <Typography sx={adminTypographySx.cardTitle}>
                Appraisal Report · {getAppraisalNumber(bundle.tctGroupIds)}
              </Typography>
              <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>
                Review the full appraisal report below before deciding.
              </Typography>
              {getBundleUploadedAt(bundle) ? (
                <AppraisalReportView bundleId={bundle.id} tctNumbers={bundleTctNumbers} />
              ) : (
                <AdminNotice tone="info">
                  Report not submitted yet. The appraiser ({bundle.appraiserName || 'unassigned'}) still needs to
                  submit it.
                </AdminNotice>
              )}
            </Box>
          );
        })}

        <AdminDecisionCard
          title="Your Decision"
          subtitle={
            canDecide
              ? "Every pledged property's appraisal report has been submitted. Review and note this appraisal before it proceeds to Credit Scoring."
              : 'Review and note this appraisal before it proceeds to Credit Scoring.'
          }
          notice={
            headApprovalDeclineReason && isPending ? (
              <AdminNotice tone="error" title="Reason for decline">
                {headApprovalDeclineReason}
              </AdminNotice>
            ) : undefined
          }
          primary={canDecide ? { label: 'Approve (Reviewed and Noted)', onClick: approve } : undefined}
          secondary={
            canDecide ? { label: 'Decline', tone: 'destructive', onClick: () => setDeclineOpen(true) } : undefined
          }
          resolved={
            canDecide
              ? undefined
              : !isPending || justApproved
                ? { tone: 'success', message: `Reviewed and noted the appraisal for ${applicantName}.` }
                : {
                    tone: 'neutral',
                    icon: 'solar:clock-circle-bold-duotone',
                    message: `Waiting on ${reportBundles.filter((bundle) => !getBundleUploadedAt(bundle)).length} appraisal report(s) before you can decide.`,
                  }
          }
        />
      </Stack>

      <ConfirmDialog
        open={declineOpen}
        onClose={closeDecline}
        title="Reason for declining"
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder="Explain what needs revision…"
            value={declineReason}
            onChange={(event) => setDeclineReason(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!declineReason.trim()}
            onClick={confirmDecline}
            sx={confirmDialogActionToneSx.destructive}
          >
            Confirm
          </Button>
        }
      />
    </Container>
  );
}
