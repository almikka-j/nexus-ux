'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import {
  FieldTable,
  AdminSignOff,
  formatSignOffDate,
  AdminChoiceTabs,
  AdminChecklist,
  AdminLabeledField,
  FieldTableRow,
  FieldColumnTable,
  adminTypographySx,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { facilityNumber, withFacilityEdits, creditRecommendationSentence } from './credit-approval-report';
import { CollateralOfferedSection } from './credit-approval-collateral';
import { TextInput, FacilityField, MultiSelectField } from './credit-approval-fields';
import {
  authorityLabels,
  RISK_OPTIONS,
  DOSRI_OPTIONS,
  FACILITY_FIELDS,
  LOAN_CYCLE_OPTIONS,
  LOAN_PRODUCT_OPTIONS,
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

// Each step's own report page (Appraisal: the first appraisal report; none yet →
// the Appraisal page). Opened from the Application Details card's View reports
// menu, beside View full application (2026-11-19 — was a View button per row of
// the Consolidated Credit Assessment).
const STEP_REPORT: Record<CreditApprovalStepKey, (id: string, appraisalReportId: string | null) => string> = {
  initialChecking: (id) => paths.admin.creditCheckingResult(id),
  callReport: (id) => paths.admin.callReportResult(id),
  creditInvestigation: (id) => paths.admin.creditInvestigationResult(id),
  appraisal: (id, bundleId) => (bundleId ? paths.admin.appraisalReportResult(bundleId) : paths.admin.appraisal(id)),
  financialEvaluation: (id) => paths.admin.financialEvaluationResult(id),
  creditScoring: (id) => paths.admin.creditScoringResult(id),
};

const REPORT_LINKS: { key: CreditApprovalStepKey; label: string; icon: string }[] = [
  { key: 'initialChecking', label: 'Initial credit checking result', icon: 'solar:clipboard-check-bold-duotone' },
  { key: 'callReport', label: 'Call report', icon: 'solar:phone-calling-rounded-bold-duotone' },
  { key: 'creditInvestigation', label: 'Credit investigation report', icon: 'solar:user-id-bold-duotone' },
  { key: 'appraisal', label: 'Appraisal report', icon: 'solar:home-2-bold-duotone' },
  { key: 'financialEvaluation', label: 'Financial evaluation report', icon: 'solar:chart-2-bold-duotone' },
  { key: 'creditScoring', label: 'Credit scoring report', icon: 'solar:medal-ribbons-star-bold-duotone' },
];

/** The earlier steps' report pages, for the Application Details card's View reports menu. */
export function creditApprovalReportLinks(applicantId: string, appraisalReportId: string | null) {
  return REPORT_LINKS.map(({ key, label, icon }) => ({ label, icon, href: STEP_REPORT[key](applicantId, appraisalReportId) }));
}

const text = (value: string) => (value.trim() ? value : '—');

// The header's label column fits its longest label on one line
// ("Account Name / Business Name", "Politically Exposed Person (PEP)").
const HEADER_LABEL_WIDTH = { sm: 240 };

// The field grid: 3 per line from md up (forms are three per row), 2 on sm.
const FIELD_GRID = {
  xs: '1fr',
  sm: 'repeat(2, minmax(0, 1fr))',
  md: 'repeat(3, minmax(0, 1fr))',
};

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

// The committees of the sheet's decision record; the one picked as the
// Required Approval Authority carries the Report Approvals decision.
const COMMITTEES = [
  { value: 'smt', label: 'Senior Management Team (SMT)' },
  { value: 'crecom', label: 'Credit Committee (CRECOM)' },
  { value: 'execom', label: 'Executive Committee (EXECOM)' },
] as const;

// Jump targets for the page's Sections nav (only the process page sets them).
// Each nav name is its section's header title (2026-11-19).
const anchorId = (key: string) => `credit-approval-${key}`;

export const CREDIT_APPROVAL_SECTIONS = [
  { id: anchorId('header'), label: 'Account Details' },
  { id: anchorId('i'), label: 'Credit Facility Summary' },
  { id: anchorId('collateral'), label: 'Collateral Offered' },
  { id: anchorId('ii'), label: 'Consolidated Credit Assessment' },
  { id: anchorId('iii'), label: 'Key Credit Indicators' },
  { id: anchorId('iv'), label: 'Credit Risk & Policy Review' },
  { id: anchorId('v'), label: 'Other Terms & Conditions' },
  { id: anchorId('vi'), label: 'Account Officer Recommendation' },
  { id: anchorId('vii'), label: 'Final Credit Approval Facility' },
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
  assignedOfficer,
  editable,
  anchors,
  onChange,
}: {
  source: CreditApprovalSource;
  report: CreditApprovalReport;
  draft: CreditApprovalDraft;
  /** Kept for callers; the step reports now open from the Application Details card. */
  applicantId?: string;
  assignedOfficer: string | null;
  editable: boolean;
  anchors?: boolean;
  onChange: (data: Partial<CreditApprovalDraft>) => void;
}) {
  // The report as shown: the officer's Credit Facility Summary edits applied.
  const shown = withFacilityEdits(report, draft.facilityEdits);
  // Facility = the loan product the officer picks (not in the application).
  const facility = draft.facilityEdits.Facility ?? '';
  // PEP (Yes / No, same options as DOSRI): the officer's answer, else the Call Report's.
  const pep = draft.pep || (source.pep === 'Yes' ? 'yes' : source.pep === 'No' ? 'no' : '');

  // The sheet's decision checkboxes (VII). On the form the officer ticks one — the recommended
  // decision; Report Approvals reviews it and makes the final one. The report shows the final
  // decision once made, else the recommended one.
  const decisionChecklist = (
    <AdminChecklist
      key="decision"
      options={DECISION_OPTIONS.filter((option) => option.value)}
      selected={
        editable
          ? draft.recommendedDecision
            ? [draft.recommendedDecision]
            : []
          : (draft.decision || draft.recommendedDecision)
            ? [draft.decision || draft.recommendedDecision]
            : []
      }
      disabled={!editable}
      row
      // One pick: the newly ticked one (unticking clears it).
      onChange={(picked) => onChange({ recommendedDecision: picked.find((value) => value !== draft.recommendedDecision) ?? '' })}
    />
  );

  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25} id={anchors ? anchorId('header') : undefined} sx={{ scrollMarginTop: 96 }}>
        {/* On the form, details that have their own field below are left out;
            the address takes the last line on its own. */}
        <FieldTable>
          <FieldTableRow labelWidth={HEADER_LABEL_WIDTH} pairs={[['Application No.', source.applicationNo], ['Date', text(source.date)]]} />
          {!editable && (
            <FieldTableRow labelWidth={HEADER_LABEL_WIDTH} pairs={[['Facility', text(facility)], ['Sub-Loan Facility', text(source.subLoanFacility)]]} />
          )}
          <FieldTableRow labelWidth={HEADER_LABEL_WIDTH} pairs={[['Account Name / Business Name', text(source.accountName)], ['Contact No.', text(source.contactNo)]]} />
          {editable ? (
            <FieldTableRow
                labelWidth={HEADER_LABEL_WIDTH}
              pairs={[['Sub-Loan Facility', text(source.subLoanFacility)], ['Nature of Work / Industry', text(source.natureOfWork)]]}
            />
          ) : (
            <>
              <FieldTableRow
                labelWidth={HEADER_LABEL_WIDTH}
                pairs={[
                  ['Nature of Work / Industry', text(source.natureOfWork)],
                  ['Loan Cycle', optionLabel(LOAN_CYCLE_OPTIONS, draft.loanCycle)],
                ]}
              />
              <FieldTableRow
                labelWidth={HEADER_LABEL_WIDTH}
                pairs={[
                  ['DOSRI', optionLabel(DOSRI_OPTIONS, draft.dosri)],
                  ['Politically Exposed Person (PEP)', pep ? optionLabel(DOSRI_OPTIONS, pep) : text(source.pep)],
                ]}
              />
            </>
          )}
          <FieldTableRow labelWidth={HEADER_LABEL_WIDTH} pairs={[['Address / Business Address', text(source.address)]]} />
        </FieldTable>
        {editable && (
          // Loan Cycle, DOSRI and PEP: three dropdowns on one line.
          <Box sx={{ display: 'grid', gap: 2, pt: 1, gridTemplateColumns: FIELD_GRID }}>
            <FacilityField
              label="Loan Cycle"
              kind="select"
              options={LOAN_CYCLE_OPTIONS.map((option) => option.label)}
              value={draft.loanCycle ? optionLabel(LOAN_CYCLE_OPTIONS, draft.loanCycle) : ''}
              onChange={(label) =>
                onChange({ loanCycle: LOAN_CYCLE_OPTIONS.find((option) => option.label === label)?.value ?? '' })
              }
            />
            <FacilityField
              label="DOSRI"
              kind="select"
              options={DOSRI_OPTIONS.map((option) => option.label)}
              value={draft.dosri ? optionLabel(DOSRI_OPTIONS, draft.dosri) : ''}
              onChange={(label) => onChange({ dosri: DOSRI_OPTIONS.find((option) => option.label === label)?.value ?? '' })}
            />
            <FacilityField
              label="Politically Exposed Person (PEP)"
              kind="select"
              options={DOSRI_OPTIONS.map((option) => option.label)}
              value={pep ? optionLabel(DOSRI_OPTIONS, pep) : ''}
              onChange={(label) => onChange({ pep: DOSRI_OPTIONS.find((option) => option.label === label)?.value ?? '' })}
            />
          </Box>
        )}
      </Stack>

      <Section anchors={anchors} index="I" title="Credit Facility Summary">
        {editable ? (
          // Every particular is a field, auto-filled; the officer's edits are kept by label.
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: FIELD_GRID }}>
            {/* Facility: the sheet's loan products; shows in the header too. */}
            <FacilityField
              label="Facility"
              kind="select"
              options={LOAN_PRODUCT_OPTIONS}
              value={facility}
              onChange={(value) => onChange({ facilityEdits: { ...draft.facilityEdits, Facility: value } })}
            />
            {report.facilitySummary.map(([label, auto]) => {
              const field = FACILITY_FIELDS[label] ?? { kind: 'text' as const };
              // Numbers prefill from the auto value ("24 months" → 24); text and selects as shown.
              const prefill = field.kind === 'select' || field.kind === 'text' ? (auto === '—' ? '' : auto) : facilityNumber(auto);
              return (
                <FacilityField
                  key={label}
                  label={label}
                  kind={field.kind}
                  options={field.options}
                  value={label in draft.facilityEdits ? draft.facilityEdits[label] : prefill}
                  onChange={(value) => onChange({ facilityEdits: { ...draft.facilityEdits, [label]: value } })}
                />
              );
            })}
          </Box>
        ) : (
          <FieldColumnTable
            columns={['Particulars', 'NEXUS Assessment']}
            template="minmax(0, 1fr) minmax(0, 1.5fr)"
            rows={shown.facilitySummary.map(([label, value]) => [label, value])}
          />
        )}
      </Section>

      {/* Collateral Offered + Collateral Description (the staging app's parts). */}
      <CollateralOfferedSection
        id={anchors ? anchorId('collateral') : undefined}
        collaterals={source.collaterals ?? []}
        draft={draft}
        editable={editable}
        onChange={onChange}
      />

      <Section anchors={anchors} index="II" title="Consolidated Credit Assessment">
        {/* No step statuses: an application only reaches Credit Approval once every step is done. */}
        {/* The step reports open from View reports at the top (Application Details card). */}
        <FieldColumnTable
          columns={['Source / Indicator', 'Summary']}
          template="minmax(0, 1fr) minmax(0, 2.2fr)"
          rows={report.assessment.map((row) => [
            <Box key={`${row.key}-source`} component="span" sx={{ display: 'block' }}>
              {row.source}
              <SupportingText>{row.covers}</SupportingText>
            </Box>,
            row.summary,
          ])}
        />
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
          <FieldTableRow pairs={[['Credit Recommendation', creditRecommendationSentence(shown.recommendation)]]} />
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
                      [
                        ...LEGAL_DOCUMENT_OPTIONS.filter((option) => draft.legalDocuments.includes(option.value)).map((option) => option.label),
                        ...(draft.otherLegalDocuments ?? []),
                      ].join(', ')
                    ),
                  ],
                ]}
              />
              <FieldTableRow pairs={[['Other Pre-Release Conditions', text(draft.otherPreReleaseConditions)]]} />
            </>
          )}
        </FieldTable>
        {editable && (
          <Stack spacing={2}>
            {/* The app's dropdown multi-select again (2026-12-11 — was a type-and-Add field). A name added
                the old way stays listed (`other:` options) until unticked; no new ones. */}
            <MultiSelectField
              label="Legal Documents"
              options={[
                ...LEGAL_DOCUMENT_OPTIONS,
                ...(draft.otherLegalDocuments ?? []).map((name) => ({ value: `other:${name}`, label: name })),
              ]}
              value={[...draft.legalDocuments, ...(draft.otherLegalDocuments ?? []).map((name) => `other:${name}`)]}
              placeholder="Select legal documents"
              onChange={(picked) =>
                onChange({
                  // In the list's order.
                  legalDocuments: LEGAL_DOCUMENT_OPTIONS.map((option) => option.value).filter((key) => picked.includes(key)),
                  otherLegalDocuments: picked.filter((key) => key.startsWith('other:')).map((key) => key.slice('other:'.length)),
                })
              }
            />
            <TextInput
              outlined
              label="Other Pre-Release Conditions"
              value={draft.otherPreReleaseConditions}
              multiline
              onChange={(otherPreReleaseConditions) => onChange({ otherPreReleaseConditions })}
            />
          </Stack>
        )}
        <FieldTable>
          <FieldTableRow pairs={[['Product Standards', 'Pending from Credit Policy']]} />
        </FieldTable>
      </Section>

      <Section anchors={anchors} index="VI" title="Account Officer Recommendation">
        {editable ? (
          <TextInput
            outlined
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
          // The form: plain fields, like V and VI — no table with fields in it (2026-12-03). The
          // report keeps the sheet's table.
          <Stack spacing={2}>
            {/* The basis on top, read-only like Credit Conditions (2026-12-03). */}
            <FieldTable>
              <FieldTableRow pairs={[['Basis (Financial Evaluation / Credit Review)', text(report.authorityBasis ?? '')]]} />
            </FieldTable>
            {/* Several committees can be required — the app's dropdown multi-select (2026-12-03). */}
            <MultiSelectField
              label="Required Approval Authority"
              options={AUTHORITY_OPTIONS}
              value={draft.approvalAuthority}
              placeholder="Select approval authority"
              onChange={(approvalAuthority) => onChange({ approvalAuthority })}
            />
            {/* The officer ticks one — the recommended decision; Report Approvals makes the final one. */}
            <AdminLabeledField label="Recommended Decision">{decisionChecklist}</AdminLabeledField>
          </Stack>
        ) : (
          <FieldColumnTable
            columns={['Particulars', 'Result', 'Financial Evaluation / Credit Review']}
            hideHeader
            template="minmax(0, 0.9fr) minmax(0, 1.3fr) minmax(0, 1.3fr)"
            rows={[
              ['Required Approval Authority', authorityLabels(draft.approvalAuthority), text(report.authorityBasis ?? '')],
              // The report shows the final decision once made, else the recommended one.
              ['Decision', decisionChecklist],
            ]}
          />
        )}
        {/* The sign-off belongs to the report, not the form. */}
        {!editable && (
          <AdminSignOff
            entries={[
              {
                label: 'Recommended by',
                name: assignedOfficer ?? 'Account Officer',
                meta: `Account Officer · ${formatSignOffDate(draft.submittedAt)}`,
                pending: !assignedOfficer,
              },
              { label: 'Reviewed by', name: 'AMD Head', meta: 'AMD Head', pending: true },
              {
                label: 'Endorsed by',
                name: draft.decidedBy ?? 'Credit Head',
                meta: `Credit Head · ${formatSignOffDate(draft.decidedAt)}`,
                pending: !draft.decidedBy,
              },
            ]}
          />
        )}
      </Section>

      {/* The sheet's Committee / Authority Decision Record — report only. */}
      {!editable && (
        <Stack spacing={1.25}>
          <AdminNumberedSectionHeader title="Committee / Authority Decision Record" />
          <FieldColumnTable
            columns={['Committee', 'Name', 'Date Approval', 'Status', 'Remarks']}
            template="minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr)"
            rows={COMMITTEES.map(({ value, label }) => {
              if (!draft.approvalAuthority.includes(value)) return [label, '—', '—', '—', '—'];
              return [
                label,
                draft.decidedBy ?? '—',
                draft.decidedAt
                  ? new Date(draft.decidedAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
                  : '—',
                draft.decision ? optionLabel(DECISION_OPTIONS, draft.decision) : draft.submittedAt ? 'For Review' : '—',
                text(draft.decisionRemarks),
              ];
            })}
          />
        </Stack>
      )}
    </Stack>
  );
}
