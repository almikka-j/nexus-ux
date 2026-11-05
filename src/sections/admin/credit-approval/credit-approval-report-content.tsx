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
  AdminChecklist,
  FieldTableRow,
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

// An auto-display field: what the officer typed, else the auto value.
const orAuto = (typed: string, auto: string | undefined) => (typed.trim() ? typed : auto && auto !== '—' ? auto : '');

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

      <Section anchors={anchors} index="IV" title="Credit Risk & Policy Review">
        <FieldTable>
          <FieldTableRow
            pairs={[
              ['Credit Recommendation — Loan Amount', report.recommendation.loanAmount],
              ['Interest Rate · Term', `${report.recommendation.interestRate} · ${report.recommendation.term}`],
            ]}
          />
          <FieldTableRow pairs={[['Risks', report.risks], ['Mitigants', report.mitigants]]} />
          {!editable && (
            <>
              <FieldTableRow pairs={[['Credit Strengths', text(orAuto(draft.creditStrengths, report.creditStrengths))]]} />
              <FieldTableRow pairs={[['Risk Acceptance Criteria (RAC)', optionLabel(COMPLIANCE_OPTIONS, draft.racCompliance)]]} />
              <FieldTableRow pairs={[['Product and Credit Policy', optionLabel(COMPLIANCE_OPTIONS, draft.productPolicyCompliance)]]} />
              <FieldTableRow pairs={[['Regulatory / AML-KYC', optionLabel(COMPLIANCE_OPTIONS, draft.regulatoryCompliance)]]} />
              <FieldTableRow
                pairs={[['Policy Deviation Reference', text(orAuto(draft.policyDeviationReference, report.policyDeviationReference))]]}
              />
              <FieldTableRow pairs={[['Risk Classification', optionLabel(RISK_OPTIONS, draft.riskClassification)]]} />
              <FieldTableRow
                pairs={[
                  ['Basis for Classification / Deviations', text(orAuto(draft.classificationBasis, report.classificationBasis))],
                ]}
              />
            </>
          )}
        </FieldTable>
        {editable && (
          <Box>
            <TextInput
              label="Credit Strengths"
              value={orAuto(draft.creditStrengths, report.creditStrengths)}
              multiline
              onChange={(creditStrengths) => onChange({ creditStrengths })}
            />
            <AdminChoiceRow
              label="Risk Acceptance Criteria (RAC)"
              value={draft.racCompliance}
              options={COMPLIANCE_OPTIONS}
              onChange={(racCompliance) => onChange({ racCompliance })}
            />
            <AdminChoiceRow
              label="Product and Credit Policy"
              value={draft.productPolicyCompliance}
              options={COMPLIANCE_OPTIONS}
              onChange={(productPolicyCompliance) => onChange({ productPolicyCompliance })}
            />
            <AdminChoiceRow
              label="Regulatory / AML-KYC"
              value={draft.regulatoryCompliance}
              options={COMPLIANCE_OPTIONS}
              onChange={(regulatoryCompliance) => onChange({ regulatoryCompliance })}
            />
            <TextInput
              label="Policy Deviation Reference"
              value={orAuto(draft.policyDeviationReference, report.policyDeviationReference)}
              placeholder="If applicable — cite the deviation"
              onChange={(policyDeviationReference) => onChange({ policyDeviationReference })}
            />
            <AdminChoiceRow
              label="Risk Classification"
              value={draft.riskClassification}
              options={RISK_OPTIONS}
              onChange={(riskClassification) => onChange({ riskClassification })}
            />
            <TextInput
              label="Basis for Classification / Deviations"
              value={orAuto(draft.classificationBasis, report.classificationBasis)}
              multiline
              placeholder="Risk drivers, policy references and the Credit Analyst's assessment"
              onChange={(classificationBasis) => onChange({ classificationBasis })}
            />
          </Box>
        )}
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
        {editable ? (
          <Box>
            <AdminChoiceRow
              label="Required Approval Authority"
              value={draft.approvalAuthority}
              options={AUTHORITY_OPTIONS}
              onChange={(approvalAuthority) => onChange({ approvalAuthority })}
            />
            <Typography sx={{ ...adminTypographySx.meta, mt: 0.75 }}>
              Selected manually until the approval matrix is set (system-determined later).
            </Typography>
          </Box>
        ) : (
          <FieldTable>
            <FieldTableRow
              pairs={[['Required Approval Authority', optionLabel(AUTHORITY_OPTIONS, draft.approvalAuthority)]]}
            />
            <FieldTableRow
              pairs={[
                ['Decision', draft.decision ? optionLabel(DECISION_OPTIONS, draft.decision) : draft.submittedAt ? 'For Review' : '—'],
                ['Remarks', text(draft.decisionRemarks)],
              ]}
            />
          </FieldTable>
        )}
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
