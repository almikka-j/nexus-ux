'use client';

import type { ReactNode } from 'react';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import {
  FieldTable,
  StatusBadge,
  adminPageSx,
  adminCardSx,
  AdminNotice,
  AdminSignOff,
  FieldTableRow,
  AdminFactChip,
  AdminFactChipRow,
  adminTypographySx,
  AdminDecisionCard,
  AdminSegmentedControl,
  ADMIN_CARD_STACK_SPACING,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { isCreditApprovalLocked } from './credit-approval-state';
import { buildCreditApprovalReport } from './credit-approval-report';
import { collectCreditApprovalSource } from './credit-approval-source';

import type {
  ComplianceStatus,
  CreditApprovalDraft,
  CreditApprovalStepKey,
  CreditApprovalDecision,
  CreditApprovalStepStatus,
} from './credit-approval-types';

// NEXUS Integrated Credit Approval Report (docs/175-credit-approval.md):
// sections I–VII auto-populated from the earlier steps, the officer's
// inputs, and the final decision recorded on this page.

// Same fixed simulated approver the approval pages use — no real logins.
const APPROVER_NAME = 'Jaime Reyes';

const COMPLIANCE_OPTIONS: { value: ComplianceStatus; label: string }[] = [
  { value: 'compliant', label: 'Compliant' },
  { value: 'deviation', label: 'Deviation' },
  { value: 'pending-verification', label: 'Pending Verification' },
];

const RISK_OPTIONS: { value: CreditApprovalDraft['riskClassification']; label: string }[] = [
  { value: 'standard', label: 'Standard Risk' },
  { value: 'elevated', label: 'Elevated Risk' },
  { value: 'high-endorsable', label: 'High Risk – Endorsable' },
  { value: 'unacceptable', label: 'Unacceptable Risk' },
];

const AUTHORITY_OPTIONS: { value: CreditApprovalDraft['approvalAuthority']; label: string }[] = [
  { value: 'smt', label: 'SMT Approval' },
  { value: 'crecom', label: 'CRECOM Approval' },
  { value: 'execom', label: 'EXECOM Approval' },
];

const DECISION_OPTIONS: { value: CreditApprovalDecision; label: string }[] = [
  { value: 'approved', label: 'Approved' },
  { value: 'approved-with-conditions', label: 'Approved with Conditions' },
  { value: 'returned', label: 'Returned / Deferred' },
  { value: 'declined', label: 'Declined' },
];

const STEP_STATUS: Record<CreditApprovalStepStatus, { tone: 'success' | 'info' | 'neutral'; label: string }> = {
  complete: { tone: 'success', label: 'Complete' },
  'in-progress': { tone: 'info', label: 'In Progress' },
  'not-started': { tone: 'neutral', label: 'Not Started' },
};

const STEP_PATH: Record<CreditApprovalStepKey, (id: string) => string> = {
  initialChecking: paths.admin.creditChecking,
  callReport: paths.admin.callReport,
  creditInvestigation: paths.admin.creditInvestigation,
  appraisal: paths.admin.appraisal,
  financialEvaluation: paths.admin.financialEvaluation,
  creditScoring: paths.admin.creditScoring,
};

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 14, bgcolor: 'common.white' } };

function SectionCard({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <Box sx={adminCardSx}>
      <Stack spacing={2}>
        <AdminNumberedSectionHeader index={index} title={title} />
        {children}
      </Stack>
    </Box>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256', mb: 0.75 }}>{children}</Typography>;
}

function TextInput({
  label,
  value,
  disabled,
  multiline,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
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
        disabled={disabled}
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
  disabled,
  hint,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  disabled: boolean;
  hint?: string;
  onChange: (value: T) => void;
}) {
  return (
    <Box>
      <FieldLabel>{label}</FieldLabel>
      <Box sx={{ overflowX: 'auto' }}>
        <AdminSegmentedControl value={value} options={options} disabled={disabled} onChange={onChange} />
      </Box>
      {hint && <Typography sx={{ ...adminTypographySx.meta, mt: 0.75 }}>{hint}</Typography>}
    </Box>
  );
}

function SupportingText({ children }: { children: ReactNode }) {
  return (
    <Typography component="span" sx={{ display: 'block', mt: 0.25, fontSize: 12, fontWeight: 500, color: '#8891A6' }}>
      {children}
    </Typography>
  );
}

const twoColumnSx = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } };

export function CreditApprovalView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    setCreditApproval,
    decideCreditApproval,
    reopenCreditApproval,
    fillCreditApprovalSample,
    clearCreditApprovalSample,
  } = useAdmin();
  const [decision, setDecision] = useState<CreditApprovalDecision>('');
  const [remarks, setRemarks] = useState('');
  const draft = review.creditApproval;
  const locked = isCreditApprovalLocked(draft);
  const sampleFilled = draft.aoJustification !== '';

  // Always in floating settings; Remove also clears a decided report.
  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'credit-approval-sample',
          label: sampleFilled || locked ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: sampleFilled || locked ? clearCreditApprovalSample : fillCreditApprovalSample,
        },
      ],
      [clearCreditApprovalSample, fillCreditApprovalSample, locked, sampleFilled]
    )
  );

  if (!signUpData) return null;

  const source = collectCreditApprovalSource(signUpData, application, review);
  const report = buildCreditApprovalReport(source);
  const set = (data: Partial<CreditApprovalDraft>) => setCreditApproval(data);
  const applicantId = encodeURIComponent(signUpData.email);
  const decisionLabel = DECISION_OPTIONS.find((option) => option.value === draft.decision)?.label;
  const needsRemarks = decision !== '' && decision !== 'approved';

  const saveDecision = () => {
    decideCreditApproval(decision, remarks, APPROVER_NAME);
    setDecision('');
    setRemarks('');
  };

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ApplicationReviewHeader step={decisionLabel ?? 'Credit Approval'} reviewStep="creditApproval" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {locked && (
          <Alert severity="info" icon={<Iconify icon="solar:lock-keyhole-bold-duotone" />}>
            {decisionLabel} by {draft.decidedBy} on {draft.decidedAt ? new Date(draft.decidedAt).toLocaleString() : '—'}.
            The report is locked — use Reopen under Decision to make changes.
          </Alert>
        )}

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>NEXUS Integrated Credit Approval Report</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>
            Auto-populated from the loan application, the Call Report (KYC) and the evaluation steps.
          </Typography>
          <Stack spacing={2}>
            <AdminFactChipRow>
              <AdminFactChip label="Application No." value={source.applicationNo} />
              <AdminFactChip label="Loan Product" value={source.loanProduct || '—'} />
              <AdminFactChip label="Sub-Loan Facility" value={source.subLoanFacility || '—'} />
              <AdminFactChip label="Facility Type" value={source.facilityType || '—'} />
              <AdminFactChip label="Date" value={source.date} />
            </AdminFactChipRow>
            <FieldTable>
              <FieldTableRow pairs={[['Account / Business Name', source.accountName || '—'], ['Contact No.', source.contactNo || '—']]} />
              <FieldTableRow pairs={[['Address / Business Address', source.address || '—'], ['Nature of Work / Industry', source.natureOfWork || '—']]} />
              <FieldTableRow pairs={[['Politically Exposed Person (PEP)', source.pep || '—'], ['Loan Cycle', draft.loanCycle || '—']]} />
            </FieldTable>
            <Box sx={twoColumnSx}>
              <ChoiceInput
                label="DOSRI"
                value={draft.dosri}
                options={[
                  { value: 'yes', label: 'Yes' },
                  { value: 'no', label: 'No' },
                ]}
                disabled={locked}
                onChange={(dosri) => set({ dosri })}
              />
              <TextInput
                label="Loan Cycle"
                value={draft.loanCycle}
                disabled={locked}
                placeholder="e.g. 1"
                onChange={(loanCycle) => set({ loanCycle })}
              />
            </Box>
          </Stack>
        </Box>

        <SectionCard index="I" title="Credit Facility Summary">
          <FieldTable>
            {report.facilitySummary.map(([label, value]) => (
              <FieldTableRow key={label} labelWidth={{ sm: '40%' }} pairs={[[label, value]]} />
            ))}
          </FieldTable>
        </SectionCard>

        <SectionCard index="II" title="Consolidated Credit Assessment">
          <FieldTable>
            {report.assessment.map((row) => (
              <FieldTableRow
                key={row.key}
                labelWidth={{ sm: '30%' }}
                pairs={[
                  [
                    row.source,
                    <Box key={row.key} component="span" sx={{ display: 'block' }}>
                      <Stack component="span" direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={0.5}>
                        <StatusBadge tone={STEP_STATUS[row.status].tone} label={STEP_STATUS[row.status].label} />
                        <Box component="span">{row.summary}</Box>
                        <Link
                          component={RouterLink}
                          href={STEP_PATH[row.key](applicantId)}
                          sx={{ fontSize: 12.5, fontWeight: 700 }}
                        >
                          Open
                        </Link>
                      </Stack>
                      <SupportingText>{row.covers}</SupportingText>
                    </Box>,
                  ],
                ]}
              />
            ))}
          </FieldTable>
        </SectionCard>

        <SectionCard index="III" title="Key Credit Indicators">
          <FieldTable>
            {report.indicators.map((row) => (
              <FieldTableRow
                key={row.label}
                labelWidth={{ sm: '30%' }}
                pairs={[
                  [
                    row.label,
                    <Box key={row.label} component="span" sx={{ display: 'block' }}>
                      {row.result}
                      <SupportingText>{row.policy}</SupportingText>
                    </Box>,
                  ],
                ]}
              />
            ))}
          </FieldTable>
        </SectionCard>

        <SectionCard index="IV" title="Credit Risk & Policy Review">
          <AdminFactChipRow>
            <AdminFactChip label="Loan Amount" value={report.recommendation.loanAmount} />
            <AdminFactChip label="Interest Rate" value={report.recommendation.interestRate} />
            <AdminFactChip label="Term" value={report.recommendation.term} />
          </AdminFactChipRow>
          <FieldTable>
            <FieldTableRow pairs={[['Risks', report.risks], ['Mitigants', report.mitigants]]} />
          </FieldTable>
          <TextInput
            label="Credit Strengths"
            value={draft.creditStrengths}
            disabled={locked}
            multiline
            onChange={(creditStrengths) => set({ creditStrengths })}
          />
          <Box sx={twoColumnSx}>
            <ChoiceInput
              label="Risk Acceptance Criteria (RAC)"
              value={draft.racCompliance}
              options={COMPLIANCE_OPTIONS}
              disabled={locked}
              onChange={(racCompliance) => set({ racCompliance })}
            />
            <ChoiceInput
              label="Product and Credit Policy"
              value={draft.productPolicyCompliance}
              options={COMPLIANCE_OPTIONS}
              disabled={locked}
              onChange={(productPolicyCompliance) => set({ productPolicyCompliance })}
            />
            <ChoiceInput
              label="Regulatory / AML-KYC"
              value={draft.regulatoryCompliance}
              options={COMPLIANCE_OPTIONS}
              disabled={locked}
              onChange={(regulatoryCompliance) => set({ regulatoryCompliance })}
            />
            <TextInput
              label="Policy Deviation Reference"
              value={draft.policyDeviationReference}
              disabled={locked}
              placeholder="Cite the deviation, if any"
              onChange={(policyDeviationReference) => set({ policyDeviationReference })}
            />
          </Box>
          <ChoiceInput
            label="Risk Classification"
            value={draft.riskClassification}
            options={RISK_OPTIONS}
            disabled={locked}
            onChange={(riskClassification) => set({ riskClassification })}
          />
          <TextInput
            label="Basis for Classification / Deviations"
            value={draft.classificationBasis}
            disabled={locked}
            multiline
            placeholder="Risk drivers, policy references and the Credit Analyst's assessment"
            onChange={(classificationBasis) => set({ classificationBasis })}
          />
        </SectionCard>

        <SectionCard index="V" title="Other Terms & Conditions">
          <Box sx={twoColumnSx}>
            <TextInput
              label="Credit Conditions"
              value={draft.creditConditions}
              disabled={locked}
              multiline
              onChange={(creditConditions) => set({ creditConditions })}
            />
            <TextInput
              label="Legal Documents"
              value={draft.legalDocuments}
              disabled={locked}
              multiline
              onChange={(legalDocuments) => set({ legalDocuments })}
            />
          </Box>
          <TextInput
            label="Other Pre-Release Conditions"
            value={draft.otherPreReleaseConditions}
            disabled={locked}
            multiline
            onChange={(otherPreReleaseConditions) => set({ otherPreReleaseConditions })}
          />
          <AdminNotice tone="info" title="Product standards">
            Standard requirements for each loan product are pending from Credit Policy.
          </AdminNotice>
        </SectionCard>

        <SectionCard index="VI" title="Account Officer Recommendation">
          <TextInput
            label="Account Officer Justification"
            value={draft.aoJustification}
            disabled={locked}
            multiline
            onChange={(aoJustification) => set({ aoJustification })}
          />
        </SectionCard>

        <SectionCard index="VII" title="Final Credit Approval Facility">
          <ChoiceInput
            label="Required Approval Authority"
            value={draft.approvalAuthority}
            options={AUTHORITY_OPTIONS}
            disabled={locked}
            hint="Selected manually until the approval matrix is set (system-determined later)."
            onChange={(approvalAuthority) => set({ approvalAuthority })}
          />
          <AdminSignOff
            entries={[
              {
                label: 'Recommended by',
                name: application.assignedOfficer ?? 'Account Officer',
                meta: 'Account Officer',
                pending: !application.assignedOfficer,
              },
              { label: 'Reviewed by', name: 'AMD Head', meta: 'AMD Head', pending: true },
              {
                label: 'Endorsed by',
                name: draft.decidedBy ?? 'Credit Head',
                meta: 'Credit Head',
                pending: !draft.decidedBy,
              },
            ]}
          />
        </SectionCard>

        <AdminDecisionCard
          title="Decision"
          subtitle="Approved may be saved as is; every other decision needs remarks."
          notice={
            locked ? undefined : (
              <Stack spacing={2}>
                <ChoiceInput label="Decision" value={decision} options={DECISION_OPTIONS} disabled={false} onChange={setDecision} />
                <TextInput
                  label={needsRemarks ? 'Remarks (required)' : 'Remarks'}
                  value={remarks}
                  disabled={false}
                  multiline
                  onChange={setRemarks}
                />
              </Stack>
            )
          }
          primary={
            locked ? undefined : { label: 'Save Decision', onClick: saveDecision, disabled: !decision || (needsRemarks && !remarks.trim()) }
          }
          resolved={
            locked
              ? {
                  tone: draft.decision === 'declined' ? 'error' : draft.decision === 'returned' ? 'warning' : 'success',
                  message: `${decisionLabel}${draft.decisionRemarks ? `: ${draft.decisionRemarks}` : ''}`,
                  action: { label: 'Reopen', icon: 'solar:restart-bold', onClick: reopenCreditApproval },
                }
              : undefined
          }
        />
      </Stack>
    </Container>
  );
}
