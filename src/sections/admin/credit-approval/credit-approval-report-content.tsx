'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import {
  FieldTable,
  StatusBadge,
  AdminSignOff,
  FieldTableRow,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import {
  RISK_OPTIONS,
  DOSRI_OPTIONS,
  optionLabel,
  AUTHORITY_OPTIONS,
  DECISION_OPTIONS,
  COMPLIANCE_OPTIONS,
} from './credit-approval-options';

import type {
  CreditApprovalDraft,
  CreditApprovalReport,
  CreditApprovalSource,
  CreditApprovalStepKey,
  CreditApprovalStepStatus,
} from './credit-approval-types';

// The NEXUS Integrated Credit Approval Report as a read-only document, in
// the PDF's order: header, then sections I–VII and the sign-off.

const STEP_STATUS: Record<CreditApprovalStepStatus, { tone: 'success' | 'error' | 'info' | 'neutral'; label: string }> = {
  complete: { tone: 'success', label: 'Complete' },
  declined: { tone: 'error', label: 'Declined' },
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

const text = (value: string) => (value.trim() ? value : '—');

function SupportingText({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ display: 'block', mt: 0.25, fontSize: 12, fontWeight: 500, color: '#8891A6' }}>
      {children}
    </Box>
  );
}

function Section({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <Stack spacing={1.25}>
      <AdminNumberedSectionHeader index={index} title={title} />
      {children}
    </Stack>
  );
}

export function CreditApprovalReportContent({
  source,
  report,
  draft,
  applicantId,
  assignedOfficer,
}: {
  source: CreditApprovalSource;
  report: CreditApprovalReport;
  draft: CreditApprovalDraft;
  applicantId: string;
  assignedOfficer: string | null;
}) {
  return (
    <Stack spacing={2.5}>
      <Box sx={{ textAlign: 'center' }}>
        <Typography sx={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.04em', color: '#1C2A6E' }}>
          NEXUS INTEGRATED CREDIT APPROVAL REPORT
        </Typography>
        <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 0.25 }}>Auto-Populated from Loan Applications</Typography>
      </Box>

      <FieldTable>
        <FieldTableRow pairs={[['Application No.', source.applicationNo], ['Date', text(source.date)]]} />
        <FieldTableRow pairs={[['Loan Product', text(source.loanProduct)], ['Sub-Loan Facility', text(source.subLoanFacility)]]} />
        <FieldTableRow pairs={[['Facility Type', text(source.facilityType)], ['Loan Cycle', text(draft.loanCycle)]]} />
        <FieldTableRow pairs={[['Account Name / Business Name', text(source.accountName)], ['Contact No.', text(source.contactNo)]]} />
        <FieldTableRow pairs={[['Address / Business Address', text(source.address)], ['Nature of Work / Industry', text(source.natureOfWork)]]} />
        <FieldTableRow
          pairs={[['DOSRI', optionLabel(DOSRI_OPTIONS, draft.dosri)], ['Politically Exposed Person (PEP)', text(source.pep)]]}
        />
      </FieldTable>

      <Section index="I" title="Credit Facility Summary">
        <FieldTable>
          {report.facilitySummary.map(([label, value]) => (
            <FieldTableRow key={label} labelWidth={{ sm: '40%' }} pairs={[[label, value]]} />
          ))}
        </FieldTable>
      </Section>

      <Section index="II" title="Consolidated Credit Assessment">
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
      </Section>

      <Section index="III" title="Key Credit Indicators">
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
      </Section>

      <Section index="IV" title="Credit Risk & Policy Review">
        <FieldTable>
          <FieldTableRow
            pairs={[
              ['Credit Recommendation — Loan Amount', report.recommendation.loanAmount],
              ['Interest Rate · Term', `${report.recommendation.interestRate} · ${report.recommendation.term}`],
            ]}
          />
          <FieldTableRow pairs={[['Credit Strengths', text(draft.creditStrengths)]]} />
          <FieldTableRow pairs={[['Risks', report.risks], ['Mitigants', report.mitigants]]} />
          <FieldTableRow pairs={[['Risk Acceptance Criteria (RAC)', optionLabel(COMPLIANCE_OPTIONS, draft.racCompliance)]]} />
          <FieldTableRow pairs={[['Product and Credit Policy', optionLabel(COMPLIANCE_OPTIONS, draft.productPolicyCompliance)]]} />
          <FieldTableRow pairs={[['Regulatory / AML-KYC', optionLabel(COMPLIANCE_OPTIONS, draft.regulatoryCompliance)]]} />
          <FieldTableRow pairs={[['Policy Deviation Reference', text(draft.policyDeviationReference)]]} />
          <FieldTableRow
            pairs={[
              ['Risk Classification', optionLabel(RISK_OPTIONS, draft.riskClassification)],
              ['Basis for Classification / Deviations', text(draft.classificationBasis)],
            ]}
          />
        </FieldTable>
      </Section>

      <Section index="V" title="Other Terms & Conditions">
        <FieldTable>
          <FieldTableRow pairs={[['Credit Conditions', text(draft.creditConditions)]]} />
          <FieldTableRow pairs={[['Legal Documents', text(draft.legalDocuments)]]} />
          <FieldTableRow pairs={[['Other Pre-Release Conditions', text(draft.otherPreReleaseConditions)]]} />
          <FieldTableRow pairs={[['Product Standards', 'Pending from Credit Policy']]} />
        </FieldTable>
      </Section>

      <Section index="VI" title="Account Officer Recommendation">
        <FieldTable>
          <FieldTableRow pairs={[['Account Officer Justification', text(draft.aoJustification)]]} />
        </FieldTable>
      </Section>

      <Section index="VII" title="Final Credit Approval Facility">
        <FieldTable>
          <FieldTableRow
            pairs={[['Required Approval Authority', optionLabel(AUTHORITY_OPTIONS, draft.approvalAuthority)]]}
          />
          <FieldTableRow
            pairs={[
              ['Decision', draft.decision ? optionLabel(DECISION_OPTIONS, draft.decision) : 'Pending'],
              ['Remarks', text(draft.decisionRemarks)],
            ]}
          />
        </FieldTable>
        <AdminSignOff
          entries={[
            {
              label: 'Recommended by',
              name: assignedOfficer ?? 'Account Officer',
              meta: 'Account Officer',
              pending: !assignedOfficer,
            },
            { label: 'Reviewed by', name: 'AMD Head', meta: 'AMD Head', pending: true },
            { label: 'Endorsed by', name: draft.decidedBy ?? 'Credit Head', meta: 'Credit Head', pending: !draft.decidedBy },
          ]}
        />
      </Section>
    </Stack>
  );
}
