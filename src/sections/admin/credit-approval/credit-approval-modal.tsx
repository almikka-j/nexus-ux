'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { useAdmin } from 'src/auth/admin-context';
import { Iconify } from 'src/components/iconify';
import {
  TONE_COLORS,
  adminCardSx,
  adminTypographySx,
  AdminSegmentedControl,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import {
  RISK_OPTIONS,
  DOSRI_OPTIONS,
  AUTHORITY_OPTIONS,
  COMPLIANCE_OPTIONS,
} from './credit-approval-options';

import type { CreditApprovalDraft } from './credit-approval-types';

// Manage form for the officer-entered parts of the Credit Approval report
// (sticky header + auto-save footer, same shell as the Bank Loans form).

const navyButtonSx = {
  bgcolor: '#1C2A6E',
  borderRadius: '10px',
  px: 2.5,
  boxShadow: 'none',
  '&:hover': { bgcolor: '#14205A', boxShadow: 'none' },
};

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } };
const twoColumnSx = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } };

function FieldLabel({ children }: { children: ReactNode }) {
  return <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256', mb: 0.75 }}>{children}</Typography>;
}

function TextInput({
  label,
  value,
  multiline,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  multiline?: boolean;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Box>
      <FieldLabel>{label}</FieldLabel>
      <TextField
        fullWidth
        size="small"
        multiline={multiline}
        minRows={multiline ? 3 : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        inputProps={{ 'aria-label': label }}
        sx={fieldSx}
      />
    </Box>
  );
}

function ChoiceInput<T extends string>({
  label,
  value,
  options,
  hint,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  hint?: string;
  onChange: (value: T) => void;
}) {
  return (
    <Box>
      <FieldLabel>{label}</FieldLabel>
      <Box sx={{ overflowX: 'auto' }}>
        <AdminSegmentedControl value={value} options={options} onChange={onChange} />
      </Box>
      {hint && <Typography sx={{ ...adminTypographySx.meta, mt: 0.75 }}>{hint}</Typography>}
    </Box>
  );
}

function FormCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <Box sx={adminCardSx}>
      <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
      <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>{subtitle}</Typography>
      <Stack spacing={2}>{children}</Stack>
    </Box>
  );
}

export function CreditApprovalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { review, setCreditApproval } = useAdmin();
  const draft = review.creditApproval;
  const set = (data: Partial<CreditApprovalDraft>) => setCreditApproval(data);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      scroll="paper"
      PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}
    >
      <DialogTitle
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          p: { xs: 2, md: 2.5 },
          bgcolor: 'common.white',
          borderBottom: '1px solid #EEF0F5',
        }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Credit Approval</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              The officer&apos;s parts of the report — everything else fills in from the earlier steps.
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close">
            <Iconify icon="mingcute:close-line" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ pt: { xs: 2, md: 2.5 } }}>
          <FormCard title="Account Details" subtitle="Not captured in the application or the Call Report.">
            <Box sx={twoColumnSx}>
              <ChoiceInput label="DOSRI" value={draft.dosri} options={DOSRI_OPTIONS} onChange={(dosri) => set({ dosri })} />
              <TextInput label="Loan Cycle" value={draft.loanCycle} placeholder="e.g. 1" onChange={(loanCycle) => set({ loanCycle })} />
            </Box>
          </FormCard>

          <FormCard title="Credit Risk & Policy Review" subtitle="Section IV of the report.">
            <TextInput
              label="Credit Strengths"
              value={draft.creditStrengths}
              multiline
              onChange={(creditStrengths) => set({ creditStrengths })}
            />
            <Box sx={twoColumnSx}>
              <ChoiceInput
                label="Risk Acceptance Criteria (RAC)"
                value={draft.racCompliance}
                options={COMPLIANCE_OPTIONS}
                onChange={(racCompliance) => set({ racCompliance })}
              />
              <ChoiceInput
                label="Product and Credit Policy"
                value={draft.productPolicyCompliance}
                options={COMPLIANCE_OPTIONS}
                onChange={(productPolicyCompliance) => set({ productPolicyCompliance })}
              />
              <ChoiceInput
                label="Regulatory / AML-KYC"
                value={draft.regulatoryCompliance}
                options={COMPLIANCE_OPTIONS}
                onChange={(regulatoryCompliance) => set({ regulatoryCompliance })}
              />
              <TextInput
                label="Policy Deviation Reference"
                value={draft.policyDeviationReference}
                placeholder="Cite the deviation, if any"
                onChange={(policyDeviationReference) => set({ policyDeviationReference })}
              />
            </Box>
            <ChoiceInput
              label="Risk Classification"
              value={draft.riskClassification}
              options={RISK_OPTIONS}
              onChange={(riskClassification) => set({ riskClassification })}
            />
            <TextInput
              label="Basis for Classification / Deviations"
              value={draft.classificationBasis}
              multiline
              placeholder="Risk drivers, policy references and the Credit Analyst's assessment"
              onChange={(classificationBasis) => set({ classificationBasis })}
            />
          </FormCard>

          <FormCard title="Other Terms & Conditions" subtitle="Section V of the report.">
            <Box sx={twoColumnSx}>
              <TextInput
                label="Credit Conditions"
                value={draft.creditConditions}
                multiline
                onChange={(creditConditions) => set({ creditConditions })}
              />
              <TextInput
                label="Legal Documents"
                value={draft.legalDocuments}
                multiline
                onChange={(legalDocuments) => set({ legalDocuments })}
              />
            </Box>
            <TextInput
              label="Other Pre-Release Conditions"
              value={draft.otherPreReleaseConditions}
              multiline
              onChange={(otherPreReleaseConditions) => set({ otherPreReleaseConditions })}
            />
          </FormCard>

          <FormCard title="Account Officer Recommendation" subtitle="Sections VI and VII of the report.">
            <TextInput
              label="Account Officer Justification"
              value={draft.aoJustification}
              multiline
              onChange={(aoJustification) => set({ aoJustification })}
            />
            <ChoiceInput
              label="Required Approval Authority"
              value={draft.approvalAuthority}
              options={AUTHORITY_OPTIONS}
              hint="Selected manually until the approval matrix is set (system-determined later)."
              onChange={(approvalAuthority) => set({ approvalAuthority })}
            />
          </FormCard>
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{ px: { xs: 2, md: 2.5 }, py: 1.5, bgcolor: 'common.white', borderTop: '1px solid #EEF0F5' }}
      >
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flex: 1, color: TONE_COLORS.success.text }}>
          <Iconify icon="solar:check-circle-bold" width={16} />
          <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>Auto-saved — changes save as you type.</Typography>
        </Stack>
        <Button onClick={onClose} variant="contained" sx={navyButtonSx}>
          Save and close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
