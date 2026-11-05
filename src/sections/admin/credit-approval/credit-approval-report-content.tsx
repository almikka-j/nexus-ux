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
  TONE_COLORS,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { TextInput } from './credit-approval-fields';
import { optionLabel, DECISION_OPTIONS } from './credit-approval-options';

import type {
  CreditApprovalDraft,
  CreditApprovalAutoValue,
  CreditApprovalReport,
  CreditApprovalSource,
  CreditApprovalStepKey,
  CreditApprovalStepStatus,
} from './credit-approval-types';

// The NEXUS Integrated Credit Approval Report in the PDF's order: header,
// sections I–VII and the sign-off. Everything is auto-populated; only the
// two AO free-text parts (Other Pre-Release Conditions, Justification) are
// filled in while the report is open.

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

// Red asterisk = not yet in the system; the default is shown until it is.
function Auto({ value }: { value: CreditApprovalAutoValue }) {
  return (
    <>
      {value.value}
      {value.notInSystem && (
        <Box component="span" title="Not yet in the system" sx={{ ml: 0.25, fontWeight: 800, color: TONE_COLORS.error.solid }}>
          *
        </Box>
      )}
    </>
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
  editable,
  onChange,
}: {
  source: CreditApprovalSource;
  report: CreditApprovalReport;
  draft: CreditApprovalDraft;
  applicantId: string;
  assignedOfficer: string | null;
  editable: boolean;
  onChange: (data: Partial<CreditApprovalDraft>) => void;
}) {
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1}>
        <FieldTable>
          <FieldTableRow pairs={[['Application No.', source.applicationNo], ['Date', text(source.date)]]} />
          <FieldTableRow pairs={[['Loan Product', text(source.loanProduct)], ['Sub-Loan Facility', text(source.subLoanFacility)]]} />
          <FieldTableRow pairs={[['Facility Type', text(source.facilityType)], ['Politically Exposed Person (PEP)', text(source.pep)]]} />
          <FieldTableRow pairs={[['Account Name / Business Name', text(source.accountName)], ['Contact No.', text(source.contactNo)]]} />
          <FieldTableRow pairs={[['Address / Business Address', text(source.address)], ['Nature of Work / Industry', text(source.natureOfWork)]]} />
          <FieldTableRow
            pairs={[
              ['DOSRI', <Auto key="dosri" value={report.dosri} />],
              ['Loan Cycle', <Auto key="cycle" value={report.loanCycle} />],
            ]}
          />
        </FieldTable>
        <Typography sx={{ fontSize: 12, fontWeight: 500, color: '#8891A6' }}>
          <Box component="span" sx={{ fontWeight: 800, color: TONE_COLORS.error.solid }}>
            *
          </Box>{' '}
          Not yet in the system — a default is shown until its source is built.
        </Typography>
      </Stack>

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
          <FieldTableRow pairs={[['Risks', report.risks], ['Mitigants', report.mitigants]]} />
          <FieldTableRow pairs={[['Credit Strengths', <Auto key="strengths" value={report.creditStrengths} />]]} />
          <FieldTableRow pairs={[['Risk Acceptance Criteria (RAC)', <Auto key="rac" value={report.racCompliance} />]]} />
          <FieldTableRow
            pairs={[['Product and Credit Policy', <Auto key="policy" value={report.productPolicyCompliance} />]]}
          />
          <FieldTableRow pairs={[['Regulatory / AML-KYC', <Auto key="aml" value={report.regulatoryCompliance} />]]} />
          <FieldTableRow
            pairs={[['Policy Deviation Reference', <Auto key="deviation" value={report.policyDeviationReference} />]]}
          />
          <FieldTableRow
            pairs={[
              ['Risk Classification', <Auto key="risk" value={report.riskClassification} />],
              ['Basis for Classification / Deviations', <Auto key="basis" value={report.classificationBasis} />],
            ]}
          />
        </FieldTable>
      </Section>

      <Section index="V" title="Other Terms & Conditions">
        <FieldTable>
          <FieldTableRow pairs={[['Credit Conditions', <Auto key="conditions" value={report.creditConditions} />]]} />
          <FieldTableRow pairs={[['Legal Documents', <Auto key="legal" value={report.legalDocuments} />]]} />
          <FieldTableRow pairs={[['Product Standards', <Auto key="standards" value={report.productStandards} />]]} />
          {!editable && (
            <FieldTableRow pairs={[['Other Pre-Release Conditions', text(draft.otherPreReleaseConditions)]]} />
          )}
        </FieldTable>
        {editable && (
          <TextInput
            label="Other Pre-Release Conditions"
            value={draft.otherPreReleaseConditions}
            multiline
            placeholder="Entered by the authorized AO"
            onChange={(otherPreReleaseConditions) => onChange({ otherPreReleaseConditions })}
          />
        )}
      </Section>

      <Section index="VI" title="Account Officer Recommendation">
        {editable ? (
          <TextInput
            label="Account Officer Justification"
            value={draft.aoJustification}
            multiline
            placeholder="Entered by the authorized AO"
            onChange={(aoJustification) => onChange({ aoJustification })}
          />
        ) : (
          <FieldTable>
            <FieldTableRow pairs={[['Account Officer Justification', text(draft.aoJustification)]]} />
          </FieldTable>
        )}
      </Section>

      <Section index="VII" title="Final Credit Approval Facility">
        <FieldTable>
          <FieldTableRow
            pairs={[['Required Approval Authority', <Auto key="authority" value={report.approvalAuthority} />]]}
          />
          <FieldTableRow
            pairs={[
              ['Decision', draft.decision ? optionLabel(DECISION_OPTIONS, draft.decision) : draft.submittedAt ? 'For Review' : '—'],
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
