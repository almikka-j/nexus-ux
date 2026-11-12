'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useRouter } from 'src/routes/hooks';
import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  type SemanticTone,
  adminTypographySx,
  adminPageSx,
  AdminDecisionCard,
  AdminDecisionHistory,
  AdminApprovalHeaderCard,
} from 'src/components/admin-ui';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { CallReportResultContent } from './call-report/call-report-result-modal';
import {
  IDENTITY_STATUS_OPTIONS,
  CALL_DISPOSITION_OPTIONS,
  INTERACTION_TYPE_OPTIONS,
} from './call-report/call-report-types';
import { SALES_REJECT_REASONS, buildDecisionReason } from './call-report/call-report-decline';

import type { CallReportApprovalStatus } from 'src/auth/admin-context';
import { useReportApprovalSamples } from './report-approval-samples';

// ----------------------------------------------------------------------
// Detail page for the Call Report Approver — reached by clicking the
// Call Report row on the merged "Report Approvals" list
// (report-approvals-view.tsx), at
// paths.admin.reportApprovalsDetail('call-report'). Rendered by the
// `/admin/report-approvals/[kind]` route — Call Report's approval status
// lives on a single flat review.callReport object (no bundles/
// multi-property concept), so this component ignores the `kind` param
// and reads context directly.
//
// The full Call Report result is displayed inline on this page (via
// CallReportResultContent — the same body CallReportResultModal wraps
// elsewhere) so the approver reviews it directly, no "View" button.
//
// Decline reuses Call Report's own Sales Reject reason flow exactly
// (SALES_REJECT_REASONS + buildDecisionReason from call-report-decline.ts)
// and performs the identical routing (-> Reconsideration), plus resets
// callReportApprovalStatus back to 'not-submitted' — functionally the
// same outcome as clicking Sales Reject directly on the Call Report page.
// ----------------------------------------------------------------------

const CALL_REPORT_STATUS_COPY: Record<CallReportApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'pending-approval': { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  'for-revision': { label: 'For Revision', tone: 'warning' },
};

// Option value → its display label ("—" when unset).
function optionLabel(options: { value: string; label: string }[], value: string) {
  return options.find((option) => option.value === value)?.label ?? '—';
}

export function CallReportApprovalBundleView() {
  // Open filled in and waiting on a decision (sample data).
  useReportApprovalSamples('call-report');

  const router = useRouter();
  const { signUpData, application } = useRegistration();
  const { review, setCallReport, setCreditChecking } = useAdmin();
  const { callReport } = review;
  const { callReportApprovalStatus, callReportSubmittedAt } = callReport;

  const [declineOpen, setDeclineOpen] = useState(false);
  const [reasonCategory, setReasonCategory] = useState('');
  const [reasonRemarks, setReasonRemarks] = useState('');
  const [justApproved, setJustApproved] = useState(false);
  const [reviseOpen, setReviseOpen] = useState(false);
  const [revisionDraft, setRevisionDraft] = useState('');

  if (!signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
          <Iconify icon="solar:document-text-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
          <Typography sx={adminTypographySx.cardTitle}>
            Request not found
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#8891A6', mb: 2.5 }}>
            This request isn&apos;t in your current session.
          </Typography>
          <Button component={RouterLink} href={paths.admin.reportApprovals} variant="outlined">
            Back to Report Approvals
          </Button>
        </Box>
      </Container>
    );
  }

  const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;
  const copy = CALL_REPORT_STATUS_COPY[callReportApprovalStatus];
  const isPending = callReportApprovalStatus === 'pending-approval';
  const submittedOnLabel = callReportSubmittedAt ? new Date(callReportSubmittedAt).toLocaleString() : '—';

  // No real second-officer login in this prototype — approving stamps a
  // fixed dummy name instead of asking the user to type one, so "Approve
  // Call Report" is a single click with no intermediate dialog.
  const handleApprove = () => {
    setCallReport({
      callReportApprovalStatus: 'approved',
      callReportApprovedAt: new Date().toISOString(),
      callReportApprovedBy: 'Jaime Reyes',
    });
    setJustApproved(true);
  };

  // Revise: back to Initial Credit Checking (For Revision); the officer
  // then needs a justification (file + remarks) to proceed to the Call
  // Report again and resubmit it.
  const confirmRevise = () => {
    const reason = revisionDraft.trim();
    if (!reason) return;
    setCallReport({
      callReportApprovalStatus: 'for-revision',
      revisionReason: reason,
      revisionRequestedAt: new Date().toISOString(),
    });
    setCreditChecking({ decision: 'pending' });
    setReviseOpen(false);
    setRevisionDraft('');
  };

  const closeDecline = () => {
    setDeclineOpen(false);
    setReasonCategory('');
    setReasonRemarks('');
  };

  // Same outcome as clicking Sales Reject directly on the Call Report
  // page (same reason format, same route to Reconsideration), plus
  // resetting callReportApprovalStatus so a fresh Call Report can be
  // submitted for approval again if this application ever re-enters the
  // forward pipeline.
  const confirmDecline = () => {
    if (!signUpData || !reasonCategory) return;
    const decisionReason = buildDecisionReason(reasonCategory, reasonRemarks);
    setCallReport({ callReportApprovalStatus: 'not-submitted', decisionReason });
    closeDecline();
    router.push(paths.admin.reconsideration(encodeURIComponent(signUpData.email)));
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

        <AdminApprovalHeaderCard
          title={applicantName}
          subtitle={`App No. ${getLoanNumber(signUpData.email)} · ${signUpData.email}`}
          status={copy}
          chips={[
            { label: 'Interaction Type', value: optionLabel(INTERACTION_TYPE_OPTIONS, callReport.interactionType) },
            { label: 'Identity Status', value: optionLabel(IDENTITY_STATUS_OPTIONS, callReport.identityStatus) },
            { label: 'Call Disposition', value: optionLabel(CALL_DISPOSITION_OPTIONS, callReport.callDisposition) },
            { label: 'Requested By', value: application.assignedOfficer ?? '—' },
            { label: 'Submitted On', value: submittedOnLabel },
          ]}
        />

        <Box sx={{ ...adminCardSx }}>
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2.5 }}>
            <Iconify icon="solar:document-text-bold-duotone" width={18} sx={{ color: '#5A6273' }} />
            <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
              Review the full call report below before deciding.
            </Typography>
          </Stack>

          <CallReportResultContent />
        </Box>

        {review.decisionHistory.length > 0 && (
          <Box sx={adminCardSx}>
            <Typography sx={adminTypographySx.cardTitle}>Decision history</Typography>
            <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>
              Sales Reject and Reconsideration at Initial Credit Checking, with the remarks and proof files.
            </Typography>
            <AdminDecisionHistory items={review.decisionHistory} />
          </Box>
        )}

        <AdminDecisionCard
          title="Your Decision"
          subtitle="This call report is waiting on your decision before Requirement Checklist unlocks."
          primary={
            isPending && !justApproved
              ? { label: 'Approve Call Report', tone: 'primary', onClick: handleApprove }
              : undefined
          }
          secondary={
            isPending && !justApproved
              ? { label: 'Revise', icon: 'solar:undo-left-round-bold', onClick: () => setReviseOpen(true) }
              : undefined
          }
          more={
            isPending && !justApproved
              ? [{ label: 'Decline', tone: 'destructive', onClick: () => setDeclineOpen(true) }]
              : undefined
          }
          resolved={
            isPending && !justApproved
              ? undefined
              : callReportApprovalStatus === 'approved'
                ? {
                    tone: 'success',
                    message: justApproved
                      ? `Approved the call report for ${applicantName}.`
                      : `You already approved the call report for ${applicantName}.`,
                  }
                : callReportApprovalStatus === 'for-revision'
                  ? {
                      tone: 'warning',
                      icon: 'solar:undo-left-round-bold-duotone',
                      message: `Sent back to Initial Credit Checking for revision: ${callReport.revisionReason}`,
                    }
                  : {
                      tone: 'neutral',
                      icon: 'solar:info-circle-bold-duotone',
                      message: `No call report has been submitted for ${applicantName} yet.`,
                    }
          }
        />
      </Stack>

      <ConfirmDialog
        open={reviseOpen}
        onClose={() => {
          setReviseOpen(false);
          setRevisionDraft('');
        }}
        title="Revise — back to Initial Credit Checking"
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Reason for revision"
            placeholder="What needs to be revised in Initial Credit Checking…"
            value={revisionDraft}
            onChange={(event) => setRevisionDraft(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!revisionDraft.trim()}
            onClick={confirmRevise}
            sx={confirmDialogActionToneSx.default}
          >
            Send for Revision
          </Button>
        }
      />

      <ConfirmDialog
        open={declineOpen}
        onClose={closeDecline}
        title="Reason for declining"
        content={
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              autoFocus
              fullWidth
              label="Reason"
              value={reasonCategory}
              onChange={(event) => setReasonCategory(event.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
            >
              {SALES_REJECT_REASONS.map((reason) => (
                <MenuItem key={reason} value={reason}>
                  {reason}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Remarks"
              placeholder="Add any additional details…"
              value={reasonRemarks}
              onChange={(event) => setReasonRemarks(event.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
            />
          </Stack>
        }
        action={
          <Button
            variant="contained"
            disabled={!reasonCategory}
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
