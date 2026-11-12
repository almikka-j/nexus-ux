'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useParams } from 'src/routes/hooks';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { fileToDataUrl } from 'src/utils/file-to-data-url';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { getLoanNumber } from 'src/utils/get-loan-number';
import {
  TONE_COLORS,
  adminCardSx,
  adminPageSx,
  adminFieldSx,
  AdminDecisionCard,
  AdminFileDropzone,
  adminTypographySx,
  AdminLabeledField,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { useSampleApplications, saveSampleReconsideration } from './sample-reconsiderations';
import { CreditCheckingResultContent } from './call-report/credit-checking-result-modal';

// ----------------------------------------------------------------------
// Reconsideration (docs/130-sales-reject-application.md): a Sales Rejected
// application — Failed Initial Credit Checking, or rejected from the Call
// Report — is reconsidered here: the reason, the Initial Credit Checking
// report, any earlier decisions, then Remarks + Supporting files and
// Proceed to Call Report. Works for the live application and for a Failed
// sample (kept in localStorage — see sample-reconsiderations.ts).
// ----------------------------------------------------------------------

// "Nov 12, 2026 · 09:05 AM"
function stamp(iso: string | null | undefined, empty = '—') {
  if (!iso) return empty;
  const date = new Date(iso);
  return `${date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })} · ${date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
}

export function ReconsiderationView() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id ? decodeURIComponent(params.id) : '';
  const { signUpData: liveSignUp, application: liveApplication } = useRegistration();
  const {
    review,
    adminUser,
    markStepEntered,
    setReconsideration,
    setCreditChecking,
    addDecisionHistory,
    addToNegativeList,
  } = useAdmin();
  const samples = useSampleApplications();
  const [remarks, setRemarks] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [notified, setNotified] = useState(false);
  const [proceedOpen, setProceedOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const closeProceed = () => {
    setProceedOpen(false);
    setRemarks('');
    setFiles([]);
  };

  const isLive = !!liveSignUp && (!id || liveSignUp.email === id);

  // Stamp when the live application's Reconsideration was started.
  useEffect(() => {
    if (isLive) markStepEntered('reconsideration');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLive]);
  const sample = isLive ? undefined : samples.find((entry) => entry.registration.signUpData?.email === id);
  const signUpData = isLive ? liveSignUp : sample?.registration.signUpData;
  const application = isLive ? liveApplication : sample?.registration.application;

  if (!signUpData || !application) return null;

  const fullName = `${signUpData.firstName} ${signUpData.lastName}`;
  const encodedId = encodeURIComponent(signUpData.email);
  const history = isLive ? review.decisionHistory : sample?.history ?? [];
  const lastReject = [...history].reverse().find((entry) => entry.kind === 'sales-reject');
  const alreadyReconsidered = !isLive && sample?.step !== 'creditChecking';
  const rejected = isLive
    ? review.reconsideration.decision === 'rejected'
    : history[history.length - 1]?.kind === 'rejected';
  const decided = alreadyReconsidered || rejected;
  const officerName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Credit Officer';
  const canProceed = !!remarks.trim() && files.length > 0 && !decided;

  const handleProceed = async () => {
    if (!canProceed) return;
    const uploaded = await Promise.all(
      files.map(async (file) => ({ fileName: file.name, fileData: await fileToDataUrl(file) }))
    );
    const entry = { kind: 'reconsideration' as const, step: 'Reconsideration', by: officerName, remarks: remarks.trim(), files: uploaded };
    setProceedOpen(false);
    if (isLive) {
      addDecisionHistory(entry);
      setReconsideration({ notes: remarks.trim(), decision: 'approved' });
      setCreditChecking({ decision: 'approved' });
      router.push(paths.admin.callReport(encodedId));
    } else {
      // A sample has no Call Report page — it moves to the Call Report on the listing.
      saveSampleReconsideration(signUpData.email, { ...entry, id: crypto.randomUUID(), at: new Date().toISOString() });
      router.push(paths.admin.accountSolicitation);
    }
  };

  // Reject: recorded with its remarks; the live client is notified and
  // added to the Negative List.
  const handleReject = () => {
    const reason = rejectRemarks.trim();
    if (!reason) return;
    const entry = { kind: 'rejected' as const, step: 'Reconsideration', by: officerName, remarks: reason, files: [] };
    setRejectOpen(false);
    if (isLive) {
      addDecisionHistory(entry);
      setReconsideration({ notes: reason, decision: 'rejected' });
      addToNegativeList({ email: signUpData.email, name: fullName, reason });
      setNotified(true);
    } else {
      saveSampleReconsideration(signUpData.email, { ...entry, id: crypto.randomUUID(), at: new Date().toISOString() });
      router.push(paths.admin.accountSolicitation);
    }
  };

  if (notified) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack alignItems="center" textAlign="center" spacing={2} sx={{ ...adminCardSx, p: { xs: 4, md: 6 } }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              bgcolor: TONE_COLORS.error.bg,
            }}
          >
            <Iconify icon="solar:letter-bold" width={26} sx={{ color: TONE_COLORS.error.solid }} />
          </Box>
          <Typography sx={{ fontSize: 18, fontWeight: 800, color: '#14172A' }}>Client has been notified</Typography>
          <Typography sx={{ fontSize: 14, color: '#8891A6', maxWidth: 420 }}>
            This application was not approved on reconsideration. The client has been notified of the outcome.
          </Typography>
          <Button component="a" href={paths.admin.accountSolicitation} variant="outlined" sx={{ borderRadius: '10px', mt: 1 }}>
            Back to Application List
          </Button>
        </Stack>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <Box>
          <Button
            href={paths.admin.accountSolicitation}
            startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
            sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
          >
            Back to Account Solicitation
          </Button>
        </Box>

        <AdminApprovalHeaderCard
          title={fullName}
          subtitle={`App No. ${getLoanNumber(signUpData.email)} · ${signUpData.email}`}
          status={
            alreadyReconsidered
              ? { tone: 'success', label: 'Reconsidered — Call Report' }
              : rejected
                ? { tone: 'error', label: 'Rejected on Reconsideration' }
                : { tone: 'error', label: 'Failed Initial Credit Checking' }
          }
          chips={[
            { label: 'Amount', value: application.financialInfo ? `₱${Number(application.financialInfo.desiredLoanAmount).toLocaleString()}` : '—' },
            { label: 'Purpose', value: application.financialInfo?.loanPurpose || '—' },
            { label: 'Officer', value: application.assignedOfficer ?? '—' },
            { label: 'Sales Rejected', value: lastReject ? stamp(lastReject.at) : '—' },
            { label: 'Started', value: isLive ? stamp(review.stepTimestamps.reconsideration) : '—' },
            {
              label: 'Completed',
              value: isLive
                ? stamp(review.stepCompletedAt.reconsideration, 'In progress')
                : alreadyReconsidered
                  ? stamp([...history].reverse().find((entry) => entry.kind === 'reconsideration')?.at)
                  : 'In progress',
            },
          ]}
        />

        {/* The Initial Credit Checking report it failed on — reason, bureaus,
            AI review, Sales Reject & Reconsideration — then the decision. */}
        <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3.5 } }}>
          <Typography sx={{ ...adminTypographySx.cardTitle, mb: 2 }}>Initial Credit Checking Result</Typography>
          <CreditCheckingResultContent hideHeader sample={sample} />
        </Box>

        <AdminDecisionCard
          title="Reconsideration"
          subtitle="Proceed to the Call Report — you'll add the remarks and supporting files — or reject it."
          primary={
            decided
              ? undefined
              : { label: 'Proceed to Call Report', onClick: () => setProceedOpen(true) }
          }
          secondary={decided ? undefined : { label: 'Reject', tone: 'destructive', onClick: () => setRejectOpen(true) }}
          resolved={
            alreadyReconsidered
              ? { tone: 'success', message: 'Reconsidered — this application is now at the Call Report.' }
              : rejected
                ? { tone: 'error', message: 'Rejected on reconsideration — the client was notified.' }
                : undefined
          }
        />
      </Stack>

      <ConfirmDialog
        open={rejectOpen}
        onClose={() => {
          setRejectOpen(false);
          setRejectRemarks('');
        }}
        title="Reject on reconsideration"
        content={
          <Box sx={{ mt: 1 }}>
            <AdminLabeledField label="Remarks">
              <TextField
                autoFocus
                fullWidth
                multiline
                minRows={3}
                placeholder="Why this application stays rejected…"
                value={rejectRemarks}
                onChange={(event) => setRejectRemarks(event.target.value)}
                sx={adminFieldSx}
              />
            </AdminLabeledField>
          </Box>
        }
        action={
          <Button
            variant="contained"
            disabled={!rejectRemarks.trim()}
            onClick={handleReject}
            sx={confirmDialogActionToneSx.destructive}
          >
            Reject
          </Button>
        }
      />

      <ConfirmDialog
        open={proceedOpen}
        onClose={closeProceed}
        title="Proceed to Call Report"
        content={
          <Stack spacing={2} sx={{ mt: 1 }}>
            <AdminLabeledField label="Remarks">
              <TextField
                autoFocus
                fullWidth
                multiline
                minRows={3}
                placeholder="Why this application is reconsidered…"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                sx={adminFieldSx}
              />
            </AdminLabeledField>
            <AdminLabeledField label="Supporting files">
              <AdminFileDropzone files={files} onChange={setFiles} />
            </AdminLabeledField>
          </Stack>
        }
        action={
          <Button variant="contained" disabled={!canProceed} onClick={handleProceed} sx={confirmDialogActionToneSx.default}>
            Proceed to Call Report
          </Button>
        }
      />
    </Container>
  );
}
