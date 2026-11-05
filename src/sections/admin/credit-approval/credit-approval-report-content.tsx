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
  AdminChoiceRow,
  AdminChoiceTabs,
  AdminChecklist,
  FieldTableRow,
  FieldColumnTable,
  adminTypographySx,
  AdminFieldRow,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { TextInput, SelectInput } from './credit-approval-fields';
import {
  RISK_OPTIONS,
  DOSRI_OPTIONS,
  LOAN_CYCLE_OPTIONS,
  LEGAL_DOCUMENT_OPTIONS,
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

// The NEXUS Integrated Credit Approval Report in the PDF's order: header,
// sections I–VII and the sign-off. While the report is open the officer's
// parts are filled in place; once decided they read back as values.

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

// IV's policy rows: the status (or the cited reference) beside the auto mitigants / assessment.
const POLICY_ROWS = [
  { label: 'Risk Acceptance Criteria (RAC)', key: 'racCompliance', note: 'rac' },
  { label: 'Product and Credit Policy', key: 'productPolicyCompliance', note: 'productPolicy' },
  { label: 'Regulatory / AML-KYC', key: 'regulatoryCompliance', note: 'regulatory' },
  { label: 'Policy Deviation Reference', key: 'policyDeviationReference', note: 'deviation' },
] as const;


function SupportingText({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ display: 'block', mt: 0.25, fontSize: 12, fontWeight: 500, color: '#8891A6' }}>
      {children}
    </Box>
  );
}

// Jump targets for the page's Sections nav (only the process page sets them).
const anchorId = (key: string) => `credit-approval-${key}`;

export const CREDIT_APPROVAL_SECTIONS = [
  { id: anchorId('header'), label: 'Account Details' },
  { id: anchorId('i'), label: 'Credit Facility Summary' },
  { id: anchorId('ii'), label: 'Credit Assessment' },
  { id: anchorId('iii'), label: 'Key Credit Indicators' },
  { id: anchorId('iv'), label: 'Risk & Policy Review' },
  { id: anchorId('v'), label: 'Terms & Conditions' },
  { id: anchorId('vi'), label: 'AO Recommendation' },
  { id: anchorId('vii'), label: 'Final Approval' },
] as const;

function Section({
  index,
  title,
  anchors,
  children,
}: {
  index: string;
  title: string;
  anchors?: boolean;
  children: ReactNode;
}) {
  return (
    <Stack spacing={1.25} id={anchors ? anchorId(index.toLowerCase()) : undefined} sx={{ scrollMarginTop: 96 }}>
      <AdminNumberedSectionHeader title={title} />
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
  editable,
  anchors,
  onChange,
}: {
  source: CreditApprovalSource;
  report: CreditApprovalReport;
  draft: CreditApprovalDraft;
  applicantId: string;
  assignedOfficer: string | null;
  editable: boolean;
  anchors?: boolean;
  onChange: (data: Partial<CreditApprovalDraft>) => void;
}) {
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25} id={anchors ? anchorId('header') : undefined} sx={{ scrollMarginTop: 96 }}>
        <FieldTable>
          <FieldTableRow pairs={[['Application No.', source.applicationNo], ['Date', text(source.date)]]} />
          <FieldTableRow pairs={[['Loan Product', text(source.loanProduct)], ['Sub-Loan Facility', text(source.subLoanFacility)]]} />
          <FieldTableRow pairs={[['Facility Type', text(source.facilityType)], ['Politically Exposed Person (PEP)', text(source.pep)]]} />
          <FieldTableRow pairs={[['Account Name / Business Name', text(source.accountName)], ['Contact No.', text(source.contactNo)]]} />
          <FieldTableRow pairs={[['Address / Business Address', text(source.address)], ['Nature of Work / Industry', text(source.natureOfWork)]]} />
          {!editable && (
            <FieldTableRow pairs={[['DOSRI', optionLabel(DOSRI_OPTIONS, draft.dosri)], ['Loan Cycle', optionLabel(LOAN_CYCLE_OPTIONS, draft.loanCycle)]]} />
          )}
        </FieldTable>
        {editable && (
          <Box>
            <AdminChoiceRow label="DOSRI" value={draft.dosri} options={DOSRI_OPTIONS} onChange={(dosri) => onChange({ dosri })} />
            <SelectInput
              label="Loan Cycle"
              value={draft.loanCycle}
              options={LOAN_CYCLE_OPTIONS}
              placeholder="Select the loan cycle"
              onChange={(loanCycle) => onChange({ loanCycle })}
            />
          </Box>
        )}
      </Stack>

      <Section anchors={anchors} index="I" title="Credit Facility Summary">
        <FieldTable>
          {report.facilitySummary.map(([label, value]) => (
            <FieldTableRow key={label} labelWidth={{ sm: '40%' }} pairs={[[label, value]]} />
          ))}
        </FieldTable>
      </Section>

      <Section anchors={anchors} index="II" title="Consolidated Credit Assessment">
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

      <Section anchors={anchors} index="III" title="Key Credit Indicators">
        <FieldColumnTable
          columns={['Indicator', 'Result', 'Policy / Assessment']}
          template="minmax(0, 1fr) minmax(0, 1.2fr) minmax(0, 1.6fr)"
          rows={report.indicators.map((row) => [
            row.label,
            row.result,
            <Box key={row.label} component="span" sx={{ fontWeight: 500, color: '#5A6273' }}>
              {row.policy}
            </Box>,
          ])}
        />
      </Section>

      <Section anchors={anchors} index="IV" title="Credit Risk & Policy Review">
        {/* Credit Recommendation together with the Credit Strengths… */}
        <FieldTable>
          <FieldTableRow
            pairs={[
              ['Loan Amount', report.recommendation.loanAmount],
              ['Interest Rate', report.recommendation.interestRate],
              ['Term', report.recommendation.term],
            ]}
          />
          <FieldTableRow pairs={[['Credit Strengths', text(report.creditStrengths ?? '')]]} />
        </FieldTable>
        {/* …then Risk and Mitigants and the policy review in the sheet's
            shape; two-cell rows span Result + Mitigants. */}
        <FieldColumnTable
          columns={['Particulars', 'Result', 'Mitigants / Assessment']}
          template="minmax(0, 0.9fr) minmax(0, 1.3fr) minmax(0, 1.3fr)"
          rows={[
            ['Risks & Mitigants', report.risks, report.mitigants],
            ...POLICY_ROWS.map(({ label, key, note }) => [
              label,
              key === 'policyDeviationReference' ? (
                text(report.policyDeviationReference ?? '')
              ) : editable ? (
                <AdminChoiceTabs
                  key={note}
                  value={draft[key]}
                  options={COMPLIANCE_OPTIONS}
                  onChange={(value) => onChange({ [key]: value })}
                />
              ) : (
                optionLabel(COMPLIANCE_OPTIONS, draft[key])
              ),
              text(report.complianceNotes?.[note] ?? ''),
            ]),
            [
              'Risk Classification',
              editable ? (
                <AdminChoiceTabs
                  key="risk"
                  value={draft.riskClassification}
                  options={RISK_OPTIONS}
                  onChange={(riskClassification) => onChange({ riskClassification })}
                />
              ) : (
                optionLabel(RISK_OPTIONS, draft.riskClassification)
              ),
            ],
            ['Basis for Classification / Deviations', text(report.classificationBasis ?? '')],
          ]}
        />
      </Section>

      <Section anchors={anchors} index="V" title="Other Terms & Conditions">
        <FieldTable>
          <FieldTableRow pairs={[['Credit Conditions', text(report.creditConditions ?? '')]]} />
          {!editable && (
            <>
              <FieldTableRow
                pairs={[
                  [
                    'Legal Documents',
                    text(
                      LEGAL_DOCUMENT_OPTIONS.filter((option) => draft.legalDocuments.includes(option.value))
                        .map((option) => option.label)
                        .join(', ')
                    ),
                  ],
                ]}
              />
              <FieldTableRow pairs={[['Other Pre-Release Conditions', text(draft.otherPreReleaseConditions)]]} />
            </>
          )}
        </FieldTable>
        {editable && (
          <Box>
            <AdminFieldRow label="Legal Documents">
              <AdminChecklist
                options={LEGAL_DOCUMENT_OPTIONS}
                selected={draft.legalDocuments}
                onChange={(legalDocuments) => onChange({ legalDocuments })}
              />
            </AdminFieldRow>
            <TextInput
              label="Other Pre-Release Conditions"
              value={draft.otherPreReleaseConditions}
              multiline
              onChange={(otherPreReleaseConditions) => onChange({ otherPreReleaseConditions })}
            />
          </Box>
        )}
        <FieldTable>
          <FieldTableRow pairs={[['Product Standards', 'Pending from Credit Policy']]} />
        </FieldTable>
      </Section>

      <Section anchors={anchors} index="VI" title="Account Officer Recommendation">
        {editable ? (
          <TextInput
            label="Account Officer Justification"
            value={draft.aoJustification}
            multiline
            onChange={(aoJustification) => onChange({ aoJustification })}
          />
        ) : (
          <FieldTable>
            <FieldTableRow pairs={[['Account Officer Justification', text(draft.aoJustification)]]} />
          </FieldTable>
        )}
      </Section>

      <Section anchors={anchors} index="VII" title="Final Credit Approval Facility">
        <FieldColumnTable
          columns={['Particulars', 'Result', 'Financial Evaluation / Credit Review']}
          template="minmax(0, 0.9fr) minmax(0, 1.3fr) minmax(0, 1.3fr)"
          rows={[
            [
              'Required Approval Authority',
              editable ? (
                <AdminChoiceTabs
                  key="authority"
                  value={draft.approvalAuthority}
                  options={AUTHORITY_OPTIONS}
                  onChange={(approvalAuthority) => onChange({ approvalAuthority })}
                />
              ) : (
                optionLabel(AUTHORITY_OPTIONS, draft.approvalAuthority)
              ),
              text(report.authorityBasis ?? ''),
            ],
            // Decided in Report Approvals, so a value here; remarks beside it.
            [
              'Decision',
              draft.decision
                ? optionLabel(DECISION_OPTIONS, draft.decision)
                : draft.submittedAt
                  ? 'For Review'
                  : 'Not yet submitted',
              text(draft.decisionRemarks),
            ],
          ]}
        />
        {/* The sign-off belongs to the report, not the form. */}
        {!editable && (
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
        )}
      </Section>
    </Stack>
  );
}
