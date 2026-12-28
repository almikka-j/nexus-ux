'use client';

import type { ReactNode } from 'react';

import { useRef, useMemo, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Tooltip from '@mui/material/Tooltip';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import { NumericFormat } from 'react-number-format';
import LinearProgress from '@mui/material/LinearProgress';

import { useAdmin } from 'src/auth/admin-context';
import type { ReviewStep } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { getLoanNumber } from 'src/utils/get-loan-number';
import { fileToDataUrl } from 'src/utils/file-to-data-url';
import { PROVINCES, ZIP_LOCATIONS, PROVINCE_CITIES, barangaysFor } from 'src/utils/ph-address';
import { GENDERS, ID_TYPES, PREFIXES, CIVIL_STATUSES, ADDRESS_TYPES, REFERRAL_SOURCES, EMPLOYMENT_STATUSES, INCOME_SOURCE_TYPES } from 'src/utils/borrower-options';
import { PHILIPPINE_BANKS } from 'src/sections/admin/bank-statement';
import { COLLATERAL_DECLARATION_OPTIONS } from 'src/sections/admin/call-report/call-report-types';
import {
  FieldTable,
  StatusBadge,
  adminCardSx,
  adminPageSx,
  FieldTableRow,
  AdminCellAuto,
  AdminCellValue,
  AdminInlineEdit,
  AdminFileDropzone,
  AdminEditedChip,
  AdminImagePreviewDialog,
  openAdminDocument,
  downloadAdminFile,
  AdminFileTypeBadge,
  useAdminToast,
  AdminSubHeading,
  AdminNotice,
  AdminTableEditPanel,
  adminRowIconButtonSx,
  adminFieldSx,
  FieldColumnTable,
  adminTypographySx,
  AdminAddEntryButton,
  AdminChecklist,
  AdminTableEmptyState,
  STEP_TONE,
  TONE_COLORS,
  AdminSectionNav,
  AdminSidePanel,
  outlinedNavyButtonSx,
  AdminNumberedSectionHeader,
  formatAdminDate,
} from 'src/components/admin-ui';
import type { SemanticTone } from 'src/components/admin-ui';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { CollapsibleSection } from 'src/components/collapsible-section';

import { ResultPageHeader } from '../result-page-header';
import { ReportsDialog, REPORT_LIST } from '../reports/reports-view';
import { collectStepDocuments, DOCUMENT_NAME_SUGGESTIONS } from './application-documents';
import { StepDocumentsBrowser } from './step-documents-browser';
import type { StepDocument } from './application-documents';
import { OfficerNotesDialog } from '../officer-notes-history';
import { buildActivityLog } from './application-activity';
import { LOAN_FACILITY_OPTIONS } from '../call-report/call-report-types';
import { useApplicationProfileStatus } from './use-application-profile-status';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import {
  isProfileEmpty,
  SAMPLE_BRANCH_OPTIONS,
  YES_NO_OPTIONS,
  SAMPLE_INDUSTRY_OPTIONS,
  createBorrowerProfile,
  createApplicationProfile,
  buildSampleBorrowerProfile,
  buildSampleCorrections,
  buildSampleApplicationProfile,
  EMPTY_ADDRESS,
  COLLATERAL_TYPES,
  comakerName,
  formatProfileDate,
  EMPLOYMENT_TYPES,
  ID_IMAGE_SLOTS,
  composeAddress,
} from './application-profile';

import type { ProfileTab, IdImageSlot, AddressParts, BorrowerProfile, ProfileComaker, ApplicationProfile } from './application-profile';

// ----------------------------------------------------------------------
// Application Profile page (docs/250-application-profile.md) — the report
// page shell (navy ResultPageHeader + attached sheet) with the Borrower
// Profile's identity header, and each section as a pill header over a report
// table you edit in place (AdminCell* inputs). The handling officer
// completes it as the application moves along; it is required before Credit
// Scoring. ?tab=<section> scrolls to that section (the Complete › links).
// ----------------------------------------------------------------------

const sectionId = (tab: ProfileTab | 'borrower' | 'contact' | 'addresses' | 'ids' | 'spouse') => `profile-${tab}`;
// v2: Layout 1 / 2 swapped on 2026-11-13, so older saved choices don't carry over.
const LAYOUT_KEY = 'hhc-lms-application-profile-layout-v2';

// Borrower Profile fields that are plain text.
type BorrowerTextKey = Exclude<keyof BorrowerProfile, 'overrides' | 'audit' | 'addressParts' | 'idImages'>;

type ListKey = 'collaterals' | 'tradeReferences' | 'topCustomers' | 'topSuppliers' | 'references' | 'loans' | 'deposits' | 'creditCards' | 'comakers';
type ListField = {
  key: string;
  label: string;
  money?: boolean;
  /** A pick list instead of free text. */
  options?: string[];
  /** A complete address (Province / City / Barangay / Street / Zip), its parts kept in `${key}Parts`. */
  address?: boolean;
  /** Fixed column width in px — sized to the longest value the field can hold. */
  width?: number;
  /** Input format besides text / money / options. */
  kind?: 'integer' | 'date';
  /** After an integer, e.g. "months" (also shown in the table). */
  suffix?: string;
  placeholder?: string;
  /** Width in the edit form, in twelfths of a row; by default the row is shared equally. */
  span?: number;
  /** A shorter column title for the table. */
  column?: string;
  /** Left out of the read-only table (still in the edit form and the printable form). */
  inTable?: false;
  /** Table only — a column built from other fields (e.g. a full name). */
  inForm?: false;
  /** Worked out from the entry, not typed: shown disabled in the form and as a column. */
  derive?: (entry: Record<string, string>) => string;
  /** A second, muted line under the value in the table (e.g. the bank's branch). */
  sub?: (entry: Record<string, string>) => string;
  /** One uploaded file (image or PDF, AdminFileDropzone): the data URL in the field, its name in `${key}Name`. */
  file?: true;
  /** Longer text (e.g. remarks) — a multi-line field. */
  multiline?: true;
};

// Each list's title — its audit entries and toasts ("Loans — 1 entry → 2 entries").
const LIST_TITLES: Record<ListKey, string> = {
  collaterals: 'Offered Collateral',
  topCustomers: 'Top Customer',
  topSuppliers: 'Top Supplier',
  tradeReferences: 'Business Reference',
  references: 'References',
  loans: 'Loans',
  creditCards: 'Credit Cards',
  deposits: 'Deposits',
  comakers: 'Co-Makers',
};

// `icon` / `empty` feed the list's empty state (AdminTableEmptyState, G3).
// `tableOrder`: the table's column order when it differs from the form's — the field that
// identifies an entry first, then how it relates, then the details.
const LISTS: Record<ListKey, { entry: string; icon: string; empty: string; fields: ListField[]; tableOrder?: string[] }> = {
  collaterals: {
    entry: 'Collateral',
    icon: 'solar:home-2-bold-duotone',
    tableOrder: ['refNo', 'marketValue', 'location'],
    empty: 'No collateral added yet',
    fields: [
      // Widths fit the longest value each can hold — "Machineries",
      // "TCT-2024-0000981", "₱1,000,000,000" — plus padding; Location takes the rest.
      { key: 'type', label: 'Type', options: COLLATERAL_TYPES, width: 112, inTable: false },
      { key: 'refNo', label: 'TCT / Ref. No.', column: 'TCT / Ref. No. · Type', width: 190, sub: (entry) => entry.type },
      { key: 'marketValue', label: 'Market Value', money: true, width: 148 },
      { key: 'location', label: 'Location', address: true },
    ],
  },
  // Trade References (2026-11-26, the staging tab): Top Customer, Top Supplier, Business Reference.
  topCustomers: {
    entry: 'Top Customer',
    icon: 'solar:users-group-rounded-bold-duotone',
    empty: 'No top customer added yet',
    fields: [
      { key: 'company', label: 'Company' },
      { key: 'contactPerson', label: 'Contact Person' },
      { key: 'designation', label: 'Designation' },
      { key: 'contactNumber', label: 'Contact No.' },
      { key: 'email', label: 'Email' },
    ],
  },
  topSuppliers: {
    entry: 'Top Supplier',
    icon: 'solar:box-bold-duotone',
    empty: 'No top supplier added yet',
    fields: [
      { key: 'company', label: 'Company' },
      { key: 'contactPerson', label: 'Contact Person' },
      { key: 'designation', label: 'Designation' },
      { key: 'contactNumber', label: 'Contact No.' },
      { key: 'email', label: 'Email' },
    ],
  },
  tradeReferences: {
    entry: 'Business Reference',
    icon: 'solar:users-group-rounded-bold-duotone',
    empty: 'No business reference added yet',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'relationship', label: 'Relationship' },
      { key: 'contactNumber', label: 'Contact Number' },
    ],
  },
  // A personal borrower's references (Work Info), like the staging app's References table.
  references: {
    entry: 'Reference',
    icon: 'solar:users-group-rounded-bold-duotone',
    empty: 'No references added yet',
    fields: [
      { key: 'details', label: 'Reference Details' },
      { key: 'relation', label: 'Relation' },
      { key: 'contact', label: 'Contact' },
    ],
  },
  loans: {
    entry: 'Loan',
    icon: 'solar:wallet-money-bold-duotone',
    empty: 'No loans added yet',
    fields: [
      // The staging app's Loans fields, three per row to save space: Institution · Facility ·
      // Approved Amount → Balance · Terms · Maturity → Collateral (whole row).
      // Table: short columns fixed to their longest value ("Approved Amount", "₱10,000,000",
      // "120 months", "2027-06-15"); Institution / Facility / Collateral share the rest.
      { key: 'institution', label: 'Financial Institution', column: 'Institution / Facility', span: 4, sub: (entry) => entry.facility },
      { key: 'facility', label: 'Loan Facility', column: 'Facility', placeholder: 'e.g. Personal Loan', span: 4, inTable: false },
      { key: 'amount', label: 'Approved Loan Amount', column: 'Approved Amount', money: true, span: 4, width: 148 },
      { key: 'balance', label: 'Loan Balance', column: 'Balance', money: true, span: 4, width: 112 },
      { key: 'terms', label: 'Loan Terms', column: 'Terms / Maturity', kind: 'integer', suffix: 'months', span: 4, width: 140, sub: (entry) => (entry.maturityDate ? `Matures ${formatProfileDate(entry.maturityDate)}` : '') },
      { key: 'maturityDate', label: 'Maturity Date', column: 'Maturity', kind: 'date', span: 4, inTable: false },
      // Loan Collateral — the Call Report's collateral list (COLLATERAL_DECLARATION_OPTIONS).
      { key: 'collateral', label: 'Loan Collateral', column: 'Collateral', options: COLLATERAL_DECLARATION_OPTIONS.map((option) => option.label), span: 12 },
    ],
  },
  creditCards: {
    entry: 'Credit Card',
    icon: 'solar:card-bold-duotone',
    empty: 'No credit cards added yet',
    fields: [
      // The staging Credit Card fields: Card Issuer on its own row, then three per row.
      // Table: short columns fixed to their longest value ("₱10,000,000", "Outstanding Balance", "2028-09-30").
      // Card Issuer — the same bank list as the Deposits' Bank (PHILIPPINE_BANKS), same table width.
      { key: 'issuer', label: 'Card Issuer', column: 'Card Issuer / Expiry', options: [...PHILIPPINE_BANKS], span: 12, width: 270, sub: (entry) => (entry.expiryDate ? `Expires ${formatProfileDate(entry.expiryDate)}` : '') },
      { key: 'creditLimit', label: 'Credit Limit', money: true, span: 4, width: 148 },
      { key: 'balance', label: 'Outstanding Balance', money: true, span: 4, width: 168 },
      { key: 'expiryDate', label: 'Expiry Date', column: 'Expiry', kind: 'date', span: 4, inTable: false },
    ],
  },
  // The one Co-maker form's fields (2026-12-28, src/sections/admin/comakers/comaker-form.tsx) — the same
  // fields, labels and order as every other Add / Edit Co-maker, three per row.
  // Table: Name / Relation · Birthdate · Birthplace · Civil Status · Citizenship (own columns);
  // no Age — the birthdate already tells it.
  comakers: {
    entry: 'Co-Maker',
    icon: 'solar:user-plus-bold-duotone',
    tableOrder: ['name', 'birthday', 'birthplace', 'civilStatus', 'citizenship'],
    empty: 'No co-makers added yet',
    fields: [
      { key: 'name', label: 'Name', column: 'Name / Relation', inForm: false, width: 210, derive: (entry) => comakerName(entry as unknown as ProfileComaker), sub: (entry) => entry.relationshipToBorrower },
      { key: 'firstName', label: 'First Name *', span: 4, inTable: false },
      { key: 'middleName', label: 'Middle Name', span: 4, inTable: false },
      { key: 'lastName', label: 'Last Name *', span: 4, inTable: false },
      { key: 'prefix', label: 'Prefix', options: PREFIXES, span: 4, inTable: false },
      { key: 'suffix', label: 'Suffix', span: 4, inTable: false },
      { key: 'relationshipToBorrower', label: 'Relationship to Borrower', column: 'Relation', span: 4, inTable: false },
      { key: 'birthday', label: 'Birthdate', kind: 'date', span: 4, width: 110 },
      { key: 'birthplace', label: 'Birthplace', span: 4 },
      { key: 'citizenship', label: 'Citizenship', span: 4 },
      { key: 'civilStatus', label: 'Civil Status', options: CIVIL_STATUSES, span: 4 },
      { key: 'contactNumber', label: 'Contact Number', span: 4, inTable: false },
      { key: 'monthlyIncome', label: 'Monthly Income', money: true, span: 4, inTable: false },
      { key: 'completeAddress', label: 'Complete Address', span: 12, inTable: false },
      { key: 'occupationEmployerName', label: 'Occupation: Employer / Business Name', span: 4, inTable: false },
      { key: 'yearsInEmploymentBusiness', label: 'Years in Employment / Business', span: 4, inTable: false },
      { key: 'primaryIdTypeAndNumber', label: 'Primary ID – Type & ID No.', span: 4, inTable: false },
      { key: 'secondaryIdTypeAndNumber', label: 'Secondary ID – Type & ID No.', span: 4, inTable: false },
      { key: 'remarks', label: 'Remarks / Others', span: 8, inTable: false },
    ],
  },
  deposits: {
    entry: 'Deposit',
    icon: 'solar:safe-square-bold-duotone',
    tableOrder: ['bank', 'accountNumber', 'accountName', 'accountType', 'contactPerson'],
    empty: 'No deposits added yet',
    fields: [
      // The staging Deposit fields in the system format, three per row (the contact pair as halves).
      // Bank — the Bank Statement's bank list (PHILIPPINE_BANKS); the rest free text like the CI Report's bank checks.
      // Table: Bank with its branch under it · Account No. · Account Name (own columns) ·
      // Account Type with the date opened under it · Contact Person with the number under it.
      { key: 'bank', label: 'Bank', column: 'Bank / Branch', options: [...PHILIPPINE_BANKS], span: 4, width: 270, sub: (entry) => entry.branch },
      { key: 'branch', label: 'Branch', span: 4, inTable: false },
      { key: 'accountName', label: 'Account Name', span: 4 },
      { key: 'accountType', label: 'Account Type', column: 'Account Type / Opened', placeholder: 'e.g. Savings', span: 4, sub: (entry) => (entry.dateOpened ? `Opened ${formatProfileDate(entry.dateOpened)}` : '') },
      { key: 'accountNumber', label: 'Account Number', column: 'Account No.', span: 4 },
      { key: 'dateOpened', label: 'Date Opened', kind: 'date', span: 4, inTable: false },
      { key: 'contactPerson', label: 'Contact Person', column: 'Contact Person / No.', span: 6, sub: (entry) => entry.contactNumber },
      { key: 'contactNumber', label: 'Contact Number', placeholder: '(02) 8123 4567', span: 6, inTable: false },
    ],
  },
};

// Each step's own page — View Application opens the one the application is on now.
const STEP_PAGE: Partial<Record<ReviewStep, (id: string) => string>> = {
  creditChecking: paths.admin.creditChecking,
  reconsideration: paths.admin.reconsideration,
  callReport: paths.admin.callReport,
  requirementChecklist: paths.admin.requirementChecklist,
  creditInvestigation: paths.admin.creditInvestigation,
  appraisal: paths.admin.appraisal,
  financialEvaluation: paths.admin.financialEvaluation,
  creditScoring: paths.admin.creditScoring,
  creditApproval: paths.admin.creditApproval,
  presentation: paths.admin.presentation,
  reviewsApproval: paths.admin.reviewsApproval,
  legal: paths.admin.legal,
};

const STEP_LABELS: Record<string, string> = {
  creditChecking: 'Initial Credit Checking',
  reconsideration: 'Reconsideration',
  callReport: 'Call Report',
  requirementChecklist: 'Requirement Checklist',
  creditInvestigation: 'Credit Investigation',
  appraisal: 'Appraisal',
  financialEvaluation: 'Financial Evaluation',
  creditScoring: 'Credit Scoring',
  creditApproval: 'Credit Approval',
  presentation: 'Presentation',
  reviewsApproval: 'Reviews and Approval',
  legal: 'Legal',
};

// The furthest stage the application has reached (2026-12-28) — by the process order, not by which
// step was entered last — through Loan Processing to **Loan Release**, the last stage: the PN &
// Disclosure (the last document before release) approved. Each stage opens its page.
const REVIEW_ORDER: ReviewStep[] = [
  'creditChecking',
  'callReport',
  'requirementChecklist',
  'creditInvestigation',
  'appraisal',
  'financialEvaluation',
  'creditScoring',
  'creditApproval',
  'presentation',
  'reviewsApproval',
  'legal',
];

type ApplicationStage = { label: string; tone: SemanticTone; href: (id: string) => string };

function furthestStage(review: ReturnType<typeof useAdmin>['review']): ApplicationStage {
  const { loanAvailment, amortization, pnDisclosure, releaseRequest } = review;
  // Loan Release (2026-12-29): once the Request Release is approved (was: the PN & Disclosure's approval).
  if (releaseRequest.approval.status === 'approved') return { label: 'Loan Release', tone: 'success', href: paths.admin.releaseRequestDetail };
  if (releaseRequest.startedAt || releaseRequest.submittedAt) return { label: 'Request Release', tone: 'info', href: paths.admin.releaseRequestDetail };
  if (pnDisclosure.startedAt || pnDisclosure.submittedAt) return { label: 'PN & Disclosure', tone: 'info', href: paths.admin.pnDisclosureDetail };
  if (amortization.startedAt || amortization.submittedAt) return { label: 'Amortization Schedule', tone: 'info', href: paths.admin.amortizationScheduleDetail };
  if (loanAvailment.requestedAt || loanAvailment.submittedAt) return { label: 'Loan Availment', tone: 'info', href: paths.admin.loanAvailmentDetail };
  const step = [...REVIEW_ORDER].reverse().find((key) => review.stepTimestamps[key]) ?? 'creditChecking';
  return { label: STEP_LABELS[step], tone: STEP_TONE[step] ?? 'info', href: STEP_PAGE[step] ?? paths.admin.creditChecking };
}

// "Edit" — opens one group (or section) for editing in place.
function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      size="small"
      onClick={onClick}
      startIcon={<Iconify icon="solar:pen-bold-duotone" width={14} />}
      sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
    >
      Edit
    </Button>
  );
}

// "Add …" in a section header — the same small navy text button as Edit.
function AddButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Button
      size="small"
      onClick={onClick}
      disabled={disabled}
      startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
      sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
    >
      {label}
    </Button>
  );
}

// A table cell with a muted second line under the value (e.g. a bank over its branch) —
// pairs a detail with what it belongs to so a table needs fewer columns.
function stackedCell(value: ReactNode, sub?: ReactNode) {
  return (
    <Box>
      {value}
      {sub ? <Typography sx={{ fontSize: 12.5, fontWeight: 500, color: '#8891A6' }}>{sub}</Typography> : null}
    </Box>
  );
}

// A group heading inside a section (e.g. Contact Details inside Personal Info) — the shared AdminSubHeading.
function SubHeading({ children }: { children: ReactNode }) {
  return <AdminSubHeading sx={{ px: 0.5, pt: 0.5 }}>{children}</AdminSubHeading>;
}

function Section({
  id,
  title,
  badge,
  onEdit,
  action,
  children,
}: {
  id: string;
  title: string;
  badge?: ReactNode;
  /** Opens the whole section in the edit dialog. */
  onEdit?: () => void;
  /** Another header action beside the badge (e.g. Add Document). */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Stack id={id} spacing={1.25} sx={{ scrollMarginTop: 96 }}>
      <AdminNumberedSectionHeader
        title={title}
        action={
          <Stack direction="row" spacing={1} alignItems="center">
            {badge}
            {action}
            {onEdit && <EditButton onClick={onEdit} />}
          </Stack>
        }
      />
      {children}
    </Stack>
  );
}

// A field shown read-only in a section and edited in its dialog.
type FieldTarget = { app: keyof ApplicationProfile } | { borrower: BorrowerTextKey } | { override: string; original: string };
type FieldDef = {
  id: string;
  label: string;
  /** Input format — matches the same field elsewhere (borrower forms, design system). */
  kind: 'text' | 'select' | 'money' | 'date' | 'mobile' | 'tin' | 'integer' | 'email' | 'address';
  options?: readonly string[];
  placeholder?: string;
  /** End adornment for an integer, e.g. "years". */
  suffix?: string;
  /** Spans both columns (addresses). */
  wide?: boolean;
  /** Edited inside that address's block (its Address Type / Insured). */
  partOf?: string;
  /** Width in the edit form, in twelfths of a row (3 = quarter, 4 = third, 6 = half); a third by default. */
  span?: 3 | 4 | 6;
  value: string;
  target: FieldTarget;
  required?: boolean;
};
type Pair = [ReactNode, ReactNode];
// Edit forms: 3 columns on desktop (a list entry: all its fields in one row),
// 2 on tablets, 1 on phones; 12px gaps like Initial Credit Checking's CIBI form.
const editGridSx = (columns: number) => ({
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: `repeat(${Math.min(columns, 4)}, minmax(0, 1fr))` },
  gap: 1.5,
});
// The edit form's order per group (field ids) — related fields side by side,
// identifiers together, addresses (with their type / insured) at the end;
// a field not listed keeps the table's order after these.
const FORM_ORDER: Record<string, string[]> = {
  personal: ['birthday', 'borrower.birthplace', 'gender', 'civil-status', 'borrower.citizenship', 'borrower.mothersMaidenName', 'borrower.cisNo', 'tin', 'discovery'],
  contact: ['mobile-no', 'borrower.landlineNo'],
  // Permanent first, then Residential (with "Same as Permanent Address") — 2026-11-26.
  addresses: ['borrower.permanentAddress', 'residential-address'],
  borrower: ['business-type', 'business-tin', 'borrower.sssUmidNo', 'borrower.secDtiRegNo', 'borrower.secDateRegistered', 'borrower.secDateExpiration', 'borrower.cisNo', 'borrower.companyWebsite', 'discovery'],
  spouse: ['spouse', 'spouse-birthday', 'borrower.spouseBirthplace', 'borrower.spouseCitizenship', 'borrower.spouseMothersMaidenName', 'borrower.spouseMobile', 'borrower.spouseTel', 'borrower.spouseEmail', 'borrower.spousePermanentAddress', 'spouse-address'],
  // Work — the staging form's rows: Status ¼ · Type ¼ · Job Title ½ → Employer ½ ·
  // Landline ¼ · E-mail ¼ → Address → Income · Length of Service (spouse: + Shipname)
  // → Reg. · Contr. Employees · Unionized?
  'work-info': ['employment-status', 'employmentType', 'position', 'employerName', 'employerContact', 'officeEmail', 'employerAddress', 'annual-gross-income', 'yearsEmployed', 'regEmployees', 'contrEmployees', 'unionized'],
  'spouse-work': ['spouseEmploymentStatus', 'spouseEmploymentType', 'spouseJobTitle', 'spouseEmployer', 'spouseOfficeLandline', 'spouseOfficeEmail', 'spouseEmployerAddress', 'spouseAnnualIncome', 'spouseLengthOfService', 'spouseShipName', 'spouseRegEmployees', 'spouseContrEmployees', 'spouseUnionized'],
  'application-info': ['branch', 'industryType', 'aveSalesIncome', 'otherSourceOfFunds'],
};
type InputSpec = Partial<Pick<FieldDef, 'kind' | 'options' | 'placeholder' | 'suffix' | 'wide' | 'partOf' | 'span'>>;

export function ApplicationProfileView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signUpData, application } = useRegistration();
  const { review, hydrated, adminUser, setApplicationProfile, setBorrowerProfile } = useAdmin();
  const status = useApplicationProfileStatus();
  const [notesOpen, setNotesOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  // The report open in its dialog — one at a time, picked from the Reports list (2026-12-28).
  const [reportKey, setReportKey] = useState<string | null>(null);
  const [activityOpen, setActivityOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  // Editing is per group, in place: one group's table turns into its form.
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [draftParts, setDraftParts] = useState<Record<string, AddressParts>>({});
  const [draftImages, setDraftImages] = useState<Partial<Record<IdImageSlot, File[]>>>({});
  // The ID image being viewed (a modal, not a new tab).
  // One image, or several side by side (an ID's Front and Back in one modal, 2026-11-26).
  const [imagePreview, setImagePreview] = useState<{ src: string; name: string; images?: { src: string; label: string }[] } | null>(null);
  const [listDraft, setListDraft] = useState<Record<string, string>[]>([]);
  // An address field's parts per list entry (entry id → field key → parts).
  const [listParts, setListParts] = useState<Record<string, Record<string, AddressParts>>>({});
  // Files picked in a list's edit form, by `${entryId}.${fieldKey}` (shown in its dropzone).
  const [listFiles, setListFiles] = useState<Record<string, File[]>>({});
  const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);
  // Promissory notes live in Documents (their own group); the one to delete.
  // A list row waiting on its Remove confirmation (G45 row actions).
  const [rowToRemove, setRowToRemove] = useState<{ key: ListKey; id: string } | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);
  // The floating "Saved" message after every save / add / delete (AdminToast, G42).
  const { showToast, toastElement } = useAdminToast();
  // Add Document: one new document at a time, above the list (which stays in view).
  const [newDocument, setNewDocument] = useState<{ name: string; remarks: string; file: string; fileName: string } | null>(null);
  const [newDocumentFiles, setNewDocumentFiles] = useState<File[]>([]);
  // Documents: the search, and which step / group cards are open (by step, or `${step}/${group}`).
  // Layout 1 ('buttons', default): Reports + Activity Log as buttons that
  // open dialogs, on a narrower centred page. Layout 2 ('side'): a right column.
  // A per-viewer preference, kept in this browser.
  const [layout, setLayout] = useState<'buttons' | 'side'>('buttons');
  useEffect(() => {
    try {
      if (window.localStorage.getItem(LAYOUT_KEY) === 'side') setLayout('side');
    } catch {
      /* storage unavailable — keep Layout 1 */
    }
  }, []);
  const switchLayout = (next: 'buttons' | 'side') => {
    setLayout(next);
    try {
      window.localStorage.setItem(LAYOUT_KEY, next);
    } catch {
      /* storage unavailable */
    }
  };

  // Sample data matching the sample application — filled once when the
  // profile is first opened empty, and by Fill with Sample Data.
  const fillSample = () => {
    const fin = application.financialInfo;
    const info = application.personalInfo;
    const sample = buildSampleApplicationProfile({
      monthlyIncome: fin?.monthlyIncome ?? 0,
      city: info?.city ?? '',
      isBusinessLoan: status.context.isBusinessLoan,
      hasCollateral: status.context.hasCollateral,
      businessType: fin?.businessType,
      hasSpouse: !!info?.spouseFirstName || info?.civilStatus === 'Married',
      officer: application.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Credit Officer'),
    });
    const corrections = buildSampleCorrections({
      originalAddress: info ? [info.address, info.barangay, info.city, info.province, info.zipCode].filter(Boolean).join(', ') : '',
      city: info?.city ?? '',
      officer: application.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Credit Officer'),
      branch: sample.branch,
    });
    // Branch is an application change; the address correction is the borrower's.
    setApplicationProfile(() => ({ ...sample, audit: corrections.audit.filter((entry) => entry.field === 'branch') }));
    const sampleBorrower = buildSampleBorrowerProfile(status.context.isBusinessLoan, !!info?.spouseFirstName || info?.civilStatus === 'Married');
    setBorrowerProfile({
      ...sampleBorrower,
      overrides: corrections.overrides,
      addressParts: { ...sampleBorrower.addressParts, ...corrections.addressParts },
      audit: corrections.audit.filter((entry) => entry.field !== 'branch'),
    });
  };
  const clearSample = () => {
    setApplicationProfile(() => createApplicationProfile());
    setBorrowerProfile(createBorrowerProfile());
  };
  const didSeed = useRef(false);
  useEffect(() => {
    if (!hydrated || didSeed.current || !signUpData) return;
    didSeed.current = true;
    if (isProfileEmpty(review.applicationProfile)) fillSample();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, signUpData?.email]);

  const profileEmpty = isProfileEmpty(review.applicationProfile);
  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'application-profile-sample',
          label: profileEmpty ? 'Fill with Sample Data' : 'Remove Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: profileEmpty ? fillSample : clearSample,
        },
        {
          key: 'application-profile-layout',
          label: layout === 'buttons' ? 'Layout 2: Reports & Activity at the side' : 'Layout 1: Reports & Activity as buttons',
          icon: 'solar:widget-5-bold-duotone',
          onClick: () => switchLayout(layout === 'buttons' ? 'side' : 'buttons'),
        },
      ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [profileEmpty, layout]
    )
  );

  // Complete › links open a section.
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setTimeout(() => document.getElementById(`profile-${tab}`)?.scrollIntoView({ block: 'start' }), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!signUpData) return null;

  const profile = review.applicationProfile;
  const borrower = review.borrowerProfile;
  const fin = application.financialInfo;
  const personal = application.personalInfo;
  const hasSpouse = !!personal?.spouseFirstName || personal?.civilStatus === 'Married';
  const spouseName = personal?.spouseFirstName ? `${personal.spouseFirstName} ${personal.spouseLastName ?? ''}`.trim() : '';
  const residentialAddress = personal
    ? [personal.address, personal.barangay, personal.city, personal.province, personal.zipCode].filter(Boolean).join(', ')
    : '';
  const fullName = [signUpData.firstName, signUpData.middleName, signUpData.lastName].filter(Boolean).join(' ');
  const missingKeys = new Set(status.missing.map((item) => item.key));
  const missingIn = (tab: ProfileTab) => status.missing.filter((item) => item.tab === tab).length;
  const isBusiness = status.context.isBusinessLoan;
  // Label column fits the longest label on the page (+ 12px padding each side, a little slack):
  // personal — "Employer / Company Address" (Work Info, 184px text); business — "SEC / DTI Registration No.".
  const labelWidth = { sm: isBusiness ? 188 : 216 };
  const requiredTabs = new Set<ProfileTab>(['application-info']);
  if (isBusiness) {
    requiredTabs.add('business');
    requiredTabs.add('trade-references');
  } else requiredTabs.add('work-info');
  if (status.context.hasCollateral) requiredTabs.add('collateral');
  const stage = furthestStage(review);

  // "2 missing", "Complete", or "Optional" — on the section header.
  // A section's badge; a section holding several tabs (Application Info + its
  // Offered Collateral) counts what is missing across the required ones.
  const badgeFor = (tab: ProfileTab | ProfileTab[]) => {
    const required = (Array.isArray(tab) ? tab : [tab]).filter((each) => requiredTabs.has(each));
    // Optional sections carry no badge (only "N missing" / "Complete" on required ones).
    if (!required.length) return null;
    const count = required.reduce((sum, each) => sum + missingIn(each), 0);
    return count ? <StatusBadge tone="warning" label={`${count} missing`} /> : <StatusBadge tone="success" label="Complete" />;
  };

  // A required field still missing gets a red asterisk.
  const label = (text: string, key?: string): ReactNode =>
    key && missingKeys.has(key) ? (
      <>
        {text}{' '}
        <Box component="span" sx={{ color: '#F04438' }}>
          *
        </Box>
      </>
    ) : (
      text
    );


  // Audit trail: every finished change, with who and when.
  const officer = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Credit Officer';
  const auditEntry = (field: string, label: string, from: string, to: string) => ({
    id: crypto.randomUUID(),
    field,
    label,
    from,
    to,
    by: officer,
    at: new Date().toISOString(),
  });
  // Application changes go to the application's audit; the borrower's details
  // (Personal Info, IDs, addresses, spouse) to the Borrower Profile's.
  // Every change to a field piles up (who, when, from → to); the edited mark
  // shows the whole history, newest first.
  const lastEdit = (field: string) => {
    const history = [...profile.audit, ...borrower.audit]
      .filter((item) => item.field === field)
      .sort((a, b) => b.at.localeCompare(a.at))
      .map(({ by, at, from, to }) => ({ by, at, from, to }));
    const [latest] = history;
    return latest ? { by: latest.by, at: latest.at, from: latest.from, history } : undefined;
  };
  // A correction made on the borrower wins; older sessions kept it on the application.
  const corrected = (field: string, original: string) => borrower.overrides[field] ?? profile.overrides[field] ?? original;

  // Each section's fields: shown read-only in its table and registered so
  // the section's Edit dialog opens them all. Values from earlier steps keep
  // their link icon; a correction is saved on the borrower.
  const registry: Record<string, FieldDef[]> = {};
  const fieldsFor = (section: string) => {
    const register = (def: FieldDef) => {
      registry[section] = registry[section] ?? [];
      if (!registry[section].some((item) => item.id === def.id)) registry[section].push(def);
    };
    return {
      auto: (field: string, text: string, original: string, source: string, editable = true, input: InputSpec = {}): Pair => {
        const value = corrected(field, original);
        if (editable) register({ id: field, label: text, kind: 'text', ...input, value, target: { override: field, original } });
        return [
          text,
          <AdminCellAuto
            key="value"
            ariaLabel={text}
            value={input.kind === 'money' && value ? `₱${Number(value).toLocaleString()}` : input.kind === 'date' ? formatProfileDate(value) : value}
            source={source}
            sourceUrl={source === 'Call Report' ? paths.admin.callReportResult(id) : paths.admin.fullApplication(id)}
            edit={lastEdit(field)}
          />,
        ];
      },
      cell: (key: keyof ApplicationProfile, text: string, money = false, input: InputSpec = {}): Pair => {
        const value = profile[key] as string;
        register({ id: key, label: text, kind: money ? 'money' : 'text', ...input, value, target: { app: key }, required: missingKeys.has(key) });
        return [
          label(text, key),
          <AdminCellValue
            key="value"
            value={money && value ? `₱${Number(value).toLocaleString()}` : input.suffix && value ? `${value} ${input.suffix}` : value}
            edit={lastEdit(key)}
          />,
        ];
      },
      selectCell: (key: keyof ApplicationProfile, text: string, options: readonly string[], input: InputSpec = {}): Pair => {
        const value = profile[key] as string;
        register({ id: key, label: text, kind: 'select', options, ...input, value, target: { app: key }, required: missingKeys.has(key) });
        return [label(text, key), <AdminCellValue key="value" value={value} edit={lastEdit(key)} />];
      },
      borrowerCell: (key: BorrowerTextKey, text: string, input: InputSpec | 'date' = {}): Pair => {
        const spec = input === 'date' ? { kind: 'date' as const } : input;
        register({ id: `borrower.${key}`, label: text, kind: 'text', ...spec, value: borrower[key], target: { borrower: key } });
        const shown = spec.kind === 'date' ? formatProfileDate(borrower[key]) : borrower[key];
        return [text, <AdminCellValue key="value" value={shown} edit={lastEdit(`borrower.${key}`)} />];
      },
      borrowerSelect: (key: BorrowerTextKey, text: string, options: readonly string[], input: InputSpec = {}): Pair => {
        register({ id: `borrower.${key}`, label: text, kind: 'select', options, ...input, value: borrower[key], target: { borrower: key } });
        return [text, <AdminCellValue key="value" value={borrower[key]} edit={lastEdit(`borrower.${key}`)} />];
      },
    };
  };
  const fBorrowerBiz = fieldsFor('borrower');
  const fPersonal = fieldsFor('personal');
  const fContact = fieldsFor('contact');
  const fAddresses = fieldsFor('addresses');
  // "Same as Permanent Address" (a checkbox in the form, not a table row): registered with the
  // residential address so it is saved and audited like its other parts.
  fAddresses.borrowerSelect('residentialSameAsPermanent', 'Same as Permanent Address', YES_NO_OPTIONS, { partOf: 'residential-address' });
  const fIds = fieldsFor('ids');
  const fSpouse = fieldsFor('spouse');
  fSpouse.borrowerSelect('spouseResidentialSameAsPermanent', 'Same as Permanent Address', YES_NO_OPTIONS, { partOf: 'spouse-address' });
  const fInfo = fieldsFor('application-info');
  const fBusiness = fieldsFor('business');
  const fBusinessContact = fieldsFor('business-contact');
  const fBusinessAddress = fieldsFor('business-address');
  const fWork = fieldsFor('work-info');
  const fSpouseWork = fieldsFor('spouse-work');

  // Saving a section: every changed field is written where it belongs and
  // audited — application fields on the application, the rest on the borrower.
  const saveFields = (
    defs: FieldDef[],
    values: Record<string, string>,
    parts: Record<string, AddressParts> = {},
    images: Partial<Record<IdImageSlot, string>> = {}
  ) => {
    const appPatch: Record<string, string> = {};
    const appParts: Record<string, AddressParts> = {};
    const borrowerParts: Record<string, AddressParts> = {};
    const appAudit: ReturnType<typeof auditEntry>[] = [];
    const borrowerPatch: Record<string, string> = {};
    const overrides = { ...borrower.overrides };
    const borrowerAudit: ReturnType<typeof auditEntry>[] = [];
    defs.forEach((def) => {
      const next = values[def.id] ?? def.value;
      if (next === def.value) return;
      if (parts[def.id]) ('app' in def.target ? appParts : borrowerParts)[def.id] = parts[def.id];
      if ('app' in def.target) {
        appPatch[def.target.app] = next;
        appAudit.push(auditEntry(def.target.app, def.label, def.value, next));
      } else if ('borrower' in def.target) {
        borrowerPatch[def.target.borrower] = next;
        borrowerAudit.push(auditEntry(`borrower.${def.target.borrower}`, def.label, def.value, next));
      } else {
        overrides[def.target.override] = next;
        borrowerAudit.push(auditEntry(def.target.override, def.label, def.value, next));
      }
    });
    if (appAudit.length)
      setApplicationProfile((current) => ({
        ...current,
        ...appPatch,
        addressParts: { ...current.addressParts, ...appParts },
        audit: [...current.audit, ...appAudit],
      }));
    // New ID images go on the borrower too, each its own audit entry.
    ID_IMAGE_SLOTS.forEach(({ slot, label: imageLabel }) => {
      if (images[slot]) borrowerAudit.push(auditEntry(`borrower.idImage.${slot}`, `${imageLabel} image`, idImage(slot) ? 'Previous image' : '', 'New image uploaded'));
    });
    if (borrowerAudit.length)
      setBorrowerProfile({
        ...borrowerPatch,
        overrides,
        addressParts: { ...borrower.addressParts, ...borrowerParts },
        idImages: { ...borrower.idImages, ...images },
        audit: [...borrower.audit, ...borrowerAudit],
      });
  };
  // An address opens in parts: the parts saved with it, or — for the
  // residential address as filed — the application's own parts; otherwise
  // the whole address goes in Street so nothing is lost.
  const partsFor = (def: FieldDef): AddressParts => {
    const stored = borrower.addressParts[def.id] ?? profile.addressParts[def.id];
    if (stored && composeAddress(stored) === def.value) return stored;
    if (def.id === 'residential-address' && personal && def.value === residentialAddress)
      return { street: personal.address ?? '', barangay: personal.barangay ?? '', city: personal.city ?? '', province: personal.province ?? '', zip: personal.zipCode ?? '' };
    return { ...EMPTY_ADDRESS, street: def.value };
  };
  const startEdit = (group: string) => {
    const defs = registry[group] ?? [];
    setDraft(Object.fromEntries(defs.map((def) => [def.id, def.value])));
    setDraftParts(Object.fromEntries(defs.filter((def) => def.kind === 'address').map((def) => [def.id, partsFor(def)])));
    setDraftImages({});
    setEditing(group);
  };
  // Several groups in one form (a section's single Edit): `key` names the open edit.
  const startGroupsEdit = (key: string, groups: string[]) => {
    const defs = groups.flatMap((group) => registry[group] ?? []);
    setDraft(Object.fromEntries(defs.map((def) => [def.id, def.value])));
    setDraftParts(Object.fromEntries(defs.filter((def) => def.kind === 'address').map((def) => [def.id, partsFor(def)])));
    setDraftImages({});
    setEditing(key);
  };
  // Personal Information has one Edit, in its header (2026-11-27): its four groups together.
  const BORROWER_EDIT = 'personal+contact+addresses+ids';
  // Business Information has one Edit, in its header (2026-11-26): its three groups together.
  const BUSINESS_EDIT = 'business+contact+address';
  // Spouse Information has one Edit, in its header (2026-11-26): details and work together.
  const SPOUSE_EDIT = 'spouse+spouse-work';
  const blankEntry = (key: ListKey): Record<string, string> => ({
    id: crypto.randomUUID(),
    ...Object.fromEntries(LISTS[key].fields.filter((field) => !field.derive).flatMap((field) => (field.file ? [[field.key, ''], [`${field.key}Name`, '']] : [[field.key, '']]))),
  });
  // `withBlank` opens the rows with a new empty entry (the empty list's Add button).
  const startListEdit = (key: ListKey, withBlank = false) => {
    const stored = profile[key] as unknown as Record<string, unknown>[];
    const addressKeys = LISTS[key].fields.filter((field) => field.address).map((field) => field.key);
    const entries = stored.map((entry) => Object.fromEntries(Object.entries(entry).filter(([, value]) => typeof value === 'string')) as Record<string, string>);
    setListDraft(withBlank ? [...entries, blankEntry(key)] : entries);
    // An address saved before it was kept in parts goes into the street line, so nothing is lost.
    setListParts(
      Object.fromEntries(
        stored.map((entry) => [
          String(entry.id),
          Object.fromEntries(
            addressKeys.map((field) => [
              field,
              (entry[`${field}Parts`] as AddressParts | undefined) ?? { ...EMPTY_ADDRESS, street: String(entry[field] ?? '') },
            ])
          ),
        ])
      )
    );
    setEditing(`list:${key}`);
  };
  // Application Information's Edit (in its header) opens Loan Information; Work Information's the
  // borrower's work. Their lists — Offered Collateral, References — edit row by row like every other
  // list (2026-12-03, G45).
  const APP_INFO_EDIT = 'application-info';
  const startAppInfoEdit = () => startEdit('application-info');
  const WORK_EDIT = 'work-info';
  const startWorkEdit = () => startEdit('work-info');
  // Lists edit one row at a time, in place (2026-12-03, docs/225 G45 — like Reviews and Approval's
  // Collateral Amendments): a row's pencil opens its fields in a full-width row right under it,
  // inside the table; Add opens a new entry above the table; the trash asks, then removes the row.
  // The whole list is kept in `listDraft` so Save goes through `saveList` (one audit entry).
  const rowEditId = (key: ListKey) => (editing?.startsWith(`row:${key}:`) ? editing.slice(`row:${key}:`.length) : null);
  const rowAddId = (key: ListKey) => (editing?.startsWith(`add:${key}:`) ? editing.slice(`add:${key}:`.length) : null);
  const startRowEdit = (key: ListKey, id: string) => {
    startListEdit(key);
    setEditing(`row:${key}:${id}`);
  };
  const startRowAdd = (key: ListKey) => {
    const entry = blankEntry(key);
    startListEdit(key);
    setListDraft((current) => [...current, entry]);
    setEditing(`add:${key}:${entry.id}`);
  };
  // Something typed — an entry with every field blank isn't saved.
  const rowHasValue = (id: string) =>
    Object.entries(listDraft.find((entry) => entry.id === id) ?? {}).some(([field, value]) => field !== 'id' && String(value ?? '').trim());
  const saveRow = (key: ListKey, title: string, added: boolean) => {
    saveList(key, title, true);
    setEditing(null);
    showToast(`${LISTS[key].entry} ${added ? 'added' : 'saved'}`);
  };
  const removeRow = (key: ListKey, id: string, title: string) => {
    const before = profile[key] as unknown as Record<string, unknown>[];
    const after = before.filter((entry) => entry.id !== id);
    const count = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;
    setApplicationProfile((current) => ({
      ...current,
      [key]: after,
      audit: [...current.audit, auditEntry(key, title, count(before.length), count(after.length))],
    }));
    showToast(`${LISTS[key].entry} removed`, 'deleted');
  };
  const saveList = (key: ListKey, title: string, quiet = false) => {
    const before = profile[key] as unknown as Record<string, unknown>[];
    const addressKeys = LISTS[key].fields.filter((field) => field.address).map((field) => field.key);
    const after = listDraft.map((entry) => ({
      ...entry,
      ...Object.fromEntries(addressKeys.map((field) => [`${field}Parts`, listParts[entry.id]?.[field] ?? EMPTY_ADDRESS])),
    }));
    const count = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;
    const comparable = (entries: Record<string, unknown>[]) => JSON.stringify(entries.map((entry) => Object.fromEntries(Object.entries(entry).sort())));
    if (comparable(before) !== comparable(after)) {
      setApplicationProfile((current) => ({
        ...current,
        [key]: after,
        audit: [...current.audit, auditEntry(key, title, count(before.length), count(after.length))],
      }));
    }
    if (quiet) return;
    setEditing(null);
    showToast(`${title} saved`);
  };
  // Each field takes the format the same field has elsewhere — the borrower
  // forms and the design system (docs/225 "Form fields"): ₱ amounts with
  // separators, +63 mobile, 000-000-000-000 TIN, native dates, pick lists.
  const fieldInput = (def: InputSpec & { kind: FieldDef['kind'] }, fieldLabel: ReactNode, value: string, set: (next: string) => void) => {
    // The name sits on the field's border (outlined label), like the Call Report's fields.
    const common = { fullWidth: true, size: 'small' as const, label: fieldLabel, placeholder: def.placeholder, sx: adminFieldSx };
    if (def.kind === 'money' || def.kind === 'integer')
      return (
        <NumericFormat
          {...common}
          customInput={TextField}
          placeholder={def.placeholder ?? (def.kind === 'money' ? '0.00' : '0')}
          value={value}
          onValueChange={({ value: next }) => set(next)}
          thousandSeparator=","
          decimalScale={def.kind === 'money' ? 2 : 0}
          allowNegative={false}
          valueIsNumericString
          InputLabelProps={{ shrink: true }}
          InputProps={
            def.kind === 'money'
              ? {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Typography sx={{ fontSize: 14, fontWeight: 700, color: TONE_COLORS.info.solid }}>₱</Typography>
                    </InputAdornment>
                  ),
                }
              : def.suffix
                ? { endAdornment: <InputAdornment position="end">{def.suffix}</InputAdornment> }
                : undefined
          }
        />
      );
    if (def.kind === 'mobile')
      return (
        <TextField
          {...common}
          placeholder={def.placeholder ?? '9171234567'}
          value={value.replace(/^\+63\s*/, '').replace(/\D/g, '')}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, 10);
            set(digits ? `+63 ${digits}` : '');
          }}
          InputLabelProps={{ shrink: true }}
          InputProps={{ startAdornment: <InputAdornment position="start">+63</InputAdornment> }}
        />
      );
    if (def.kind === 'tin')
      return (
        <TextField
          {...common}
          placeholder="000-000-000-000"
          value={value}
          onChange={(event) =>
            set(
              event.target.value
                .replace(/\D/g, '')
                .slice(0, 12)
                .replace(/(\d{3})(?=\d)/g, '$1-')
            )
          }
        />
      );
    if (def.kind === 'select') {
      // Keep a value the list doesn't have (filed before the list changed).
      const options = value && !(def.options ?? []).includes(value) ? [value, ...(def.options ?? [])] : (def.options ?? []);
      return (
        <TextField
          {...common}
          select
          value={value}
          onChange={(event) => set(event.target.value)}
          SelectProps={{ displayEmpty: true }}
          InputLabelProps={{ shrink: true }}
        >
          <MenuItem value="">
            <em>Select…</em>
          </MenuItem>
          {options.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </TextField>
      );
    }
    return (
      <TextField
        {...common}
        type={def.kind === 'date' ? 'date' : def.kind === 'email' ? 'email' : 'text'}
        InputLabelProps={def.kind === 'date' || def.placeholder ? { shrink: true } : undefined}
        value={value}
        onChange={(event) => set(event.target.value)}
      />
    );
  };

  // A group's form fields in FORM_ORDER (then the table's order); a field that
  // belongs to an address is edited inside that address's block instead.
  const formFields = (group: string) => {
    const defs = (registry[group] ?? []).filter((def) => !def.partOf);
    const order = FORM_ORDER[group] ?? [];
    const rank = (def: FieldDef, index: number) => {
      const at = order.indexOf(def.id);
      return at >= 0 ? at : order.length + index;
    };
    return defs.map((def, index) => ({ def, at: rank(def, index) })).sort((a, b) => a.at - b.at).map(({ def }) => def);
  };

  // An address in parts — Province → City → Barangay (the sample lists in
  // src/utils/ph-address.ts, like the CI Report), then Street and Zip; a
  // known zip fills Province and City (like the borrower's onboarding).
  // The full address is rebuilt as the parts change.
  // An address in parts — Province → City → Barangay (cascading), street, zip
  // (a known zip fills Province and City); `extra` adds fields to its grid.
  const addressParts = (parts: AddressParts, onChange: (next: AddressParts) => void, extra?: ReactNode) => {
    const set = (patch: Partial<AddressParts>) => onChange({ ...parts, ...patch });
    const cities = PROVINCE_CITIES[parts.province] ?? [];
    const barangays = barangaysFor(parts.province, parts.city);
    const pick = (name: string, value: string, options: string[], onPick: (next: string) => void) =>
      options.length
        ? fieldInput({ kind: 'select', options }, name, value, onPick)
        : fieldInput({ kind: 'text' }, name, value, onPick);
    return (
      <Box sx={editGridSx(3)}>
          {pick('Province', parts.province, PROVINCES, (province) => set({ province, city: '', barangay: '' }))}
          {pick('City / Municipality', parts.city, cities, (city) => set({ city, barangay: '' }))}
          {pick('Barangay', parts.barangay, barangays, (barangay) => set({ barangay }))}
          <Box sx={{ gridColumn: { md: 'span 2' } }}>
            {fieldInput({ kind: 'text', placeholder: '123 Mabini St.' }, 'House / Unit No., Street', parts.street, (street) => set({ street }))}
          </Box>
          {fieldInput({ kind: 'text', placeholder: '1121' }, 'Zip Code', parts.zip, (value) => {
            const zip = value.replace(/\D/g, '').slice(0, 4);
            const known = ZIP_LOCATIONS[zip];
            set(known ? { zip, province: known.province, city: known.city, barangay: known.barangays.includes(parts.barangay) ? parts.barangay : '' } : { zip });
          })}
          {extra}
      </Box>
    );
  };
  // Residential / Permanent pairs (2026-11-26): Permanent comes first; Residential has "Same
  // as Permanent Address" — no typing, the permanent address shows instead, and on save the
  // residential address, its parts, type and insured take the permanent's.
  const SAME_ADDRESS_PAIRS = [
    { residential: 'residential-address', permanent: 'borrower.permanentAddress', flag: 'borrower.residentialSameAsPermanent', resType: 'borrower.residentialAddressType', resInsured: 'borrower.residentialAddressInsured', permType: 'borrower.permanentAddressType', permInsured: 'borrower.permanentAddressInsured' },
    { residential: 'spouse-address', permanent: 'borrower.spousePermanentAddress', flag: 'borrower.spouseResidentialSameAsPermanent', resType: 'borrower.spouseResidentialAddressType', resInsured: 'borrower.spouseResidentialAddressInsured', permType: 'borrower.spousePermanentAddressType', permInsured: 'borrower.spousePermanentAddressInsured' },
  ];
  const SAME_FLAGS = SAME_ADDRESS_PAIRS.map((pair) => pair.flag);
  const addressInput = (def: FieldDef) => {
    // An address's Type / Insured fields — looked up in every group, so a section's single
    // Edit (several groups in one form) keeps them.
    const related = Object.values(registry)
      .flat()
      .filter((item) => item.partOf === def.id && !SAME_FLAGS.includes(item.id));
    const pair = SAME_ADDRESS_PAIRS.find((item) => item.residential === def.id);
    const sameAsPermanent = !!pair && draft[pair.flag] === 'Yes';
    return (
      <Box>
        <Typography sx={{ ...adminTypographySx.fieldLabel, mb: 1.5 }}>{label(def.label, def.required ? String(def.id) : undefined)}</Typography>
        {pair && (
          <Box sx={{ mb: 1.5 }}>
            <AdminChecklist
              row
              options={[{ value: 'Yes', label: 'Same as Permanent Address' }]}
              selected={sameAsPermanent ? ['Yes'] : []}
              onChange={(ticked) => setDraft((current) => ({ ...current, [pair.flag]: ticked.length ? 'Yes' : 'No' }))}
            />
          </Box>
        )}
        {pair && sameAsPermanent ? (
          // The permanent address shows here — nothing while it is still blank.
          draft[pair.permanent] ? (
            <Box sx={{ px: 1.5, py: 1.25, border: '1px solid #EEF0F5', borderRadius: '10px', bgcolor: '#FAFBFD' }}>
              <Typography sx={{ fontSize: 13, color: '#14172A' }}>{draft[pair.permanent]}</Typography>
              {(draft[pair.permType] || draft[pair.permInsured]) && (
                <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 0.25 }}>
                  {[draft[pair.permType], draft[pair.permInsured] && `Insured: ${draft[pair.permInsured]}`].filter(Boolean).join(' · ')}
                </Typography>
              )}
            </Box>
          ) : null
        ) : (
          addressParts(
            draftParts[def.id] ?? EMPTY_ADDRESS,
            (next) => {
              setDraftParts((current) => ({ ...current, [def.id]: next }));
              setDraft((current) => ({ ...current, [def.id]: composeAddress(next) }));
            },
            related.map((item) => (
              <Box key={item.id}>
                {fieldInput(item, item.label, draft[item.id] ?? '', (next) => setDraft((current) => ({ ...current, [item.id]: next })))}
              </Box>
            ))
          )
        )}
      </Box>
    );
  };
  // Applied on every save: each ticked pair copies the permanent address into the residential.
  const withSameAddress = (values: Record<string, string>, parts: Record<string, AddressParts>) =>
    SAME_ADDRESS_PAIRS.reduce(
      (acc, pair) =>
        acc.values[pair.flag] === 'Yes'
          ? {
              values: {
                ...acc.values,
                [pair.residential]: acc.values[pair.permanent] ?? '',
                [pair.resType]: acc.values[pair.permType] ?? '',
                [pair.resInsured]: acc.values[pair.permInsured] ?? '',
              },
              parts: { ...acc.parts, [pair.residential]: acc.parts[pair.permanent] ?? EMPTY_ADDRESS },
            }
          : acc,
      { values, parts }
    );

  // ID images: one uploaded on the profile wins; otherwise the application's
  // own upload (primary front / back — no secondary image is collected).
  const filedIdImage = (slot: IdImageSlot) => {
    const file = slot === 'primaryFront' ? personal?.idFile : slot === 'primaryBack' ? personal?.idFileBack : null;
    return typeof file === 'string' ? file : null;
  };
  const idImage = (slot: IdImageSlot) => borrower.idImages[slot] ?? filedIdImage(slot);
  // A field cell in a column table: drop its own inset so the value lines up
  // with the column title (plain cells and titles share the table's padding).
  const flush = (node: ReactNode) => <Box sx={{ mx: -1, minWidth: 0 }}>{node}</Box>;
  // The Image column of the Presented IDs table: View (front / back) opens
  // the image full size; a replaced image carries the edited mark with its history.
  // A file's View: an image opens in the preview dialog, a PDF in a new tab.
  const fileLink = (src: string, name: string, text: string) =>
    src.startsWith('data:image') ? (
      viewLink(src, name, text)
    ) : (
      <Button
        key={name}
        size="small"
        onClick={() => openAdminDocument(src, name)}
        startIcon={<Iconify icon="solar:eye-bold-duotone" width={14} />}
        sx={{ minWidth: 0, px: 0.75, py: 0, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
      >
        {text}
      </Button>
    );
  const viewLink = (src: string, name: string, text: string) => (
    <Button
      key={name}
      size="small"
      onClick={() => setImagePreview({ src, name })}
      startIcon={<Iconify icon="solar:eye-bold-duotone" width={14} />}
      sx={{ minWidth: 0, px: 0.75, py: 0, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
    >
      {text}
    </Button>
  );
  const idImageLinks = (id: 'primary' | 'secondary') => {
    const front = idImage(`${id}Front`);
    const back = idImage(`${id}Back`);
    const name = id === 'primary' ? 'Primary ID' : 'Secondary ID';
    if (!front && !back) return <Typography sx={{ fontSize: 13, color: '#8891A6' }}>Not provided</Typography>;
    const edit = lastEdit(`borrower.idImage.${id}Front`) ?? lastEdit(`borrower.idImage.${id}Back`);
    return (
      // One View — Front and Back together in one modal (2026-11-26).
      <Stack direction="row" alignItems="center" spacing={0.25}>
        <Button
          size="small"
          onClick={() =>
            setImagePreview({
              src: front ?? back ?? '',
              name,
              images: [
                ...(front ? [{ src: front, label: 'Front' }] : []),
                ...(back ? [{ src: back, label: 'Back' }] : []),
              ],
            })
          }
          startIcon={<Iconify icon="solar:eye-bold-duotone" width={14} />}
          sx={{ minWidth: 0, px: 0.75, py: 0, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
        >
          View
        </Button>
        {edit && <AdminEditedChip edit={edit} />}
      </Stack>
    );
  };
  const selfieLink = application.selfiePhoto ? (
    viewLink(application.selfiePhoto, 'Selfie with ID', 'View')
  ) : (
    <Typography sx={{ fontSize: 13, color: '#8891A6' }}>Not provided</Typography>
  );

  // In the Presented IDs form: each ID image slot — its name, View for the
  // current image, and the admin upload dropzone (AdminFileDropzone, one
  // image) to replace it; a reminder when an ID's type or number changed
  // but its image didn't.
  const idImagesEditor = () => {
    const changed = (ids: string[]) =>
      ids.some((key) => {
        const def = (registry.ids ?? []).find((item) => item.id === key);
        return def && (draft[key] ?? def.value) !== def.value;
      });
    const stale = [
      changed(['primary-id', 'primary-id-no']) && !draftImages.primaryFront?.length && 'Primary',
      changed(['borrower.secondaryIdType', 'borrower.secondaryIdNo']) && !draftImages.secondaryFront?.length && 'Secondary',
    ].filter(Boolean);
    return (
      <Stack spacing={1.5} sx={{ mt: 2.5 }}>
        <Typography sx={adminTypographySx.fieldLabel}>ID images</Typography>
        {stale.length > 0 && (
          <AdminNotice tone="warning" title={`The ${stale.join(' and ')} ID changed`}>
            Upload the new ID&apos;s image so the picture matches the ID details.
          </AdminNotice>
        )}
        <Box sx={{ ...editGridSx(2), rowGap: 2 }}>
          {ID_IMAGE_SLOTS.map(({ slot, label: imageLabel }) => {
            const current = idImage(slot);
            return (
              <Box key={slot}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.75, minHeight: 24 }}>
                  <Typography sx={adminTypographySx.fieldLabel}>{imageLabel}</Typography>
                  {current ? (
                    viewLink(current, imageLabel, 'View current')
                  ) : (
                    <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>No image yet</Typography>
                  )}
                </Stack>
                <AdminFileDropzone
                  single
                  imagesOnly
                  files={draftImages[slot] ?? []}
                  onChange={(files) => setDraftImages((value) => ({ ...value, [slot]: files }))}
                  label={current ? 'Choose a new image to replace it' : 'Choose an image'}
                />
              </Box>
            );
          })}
        </Box>
      </Stack>
    );
  };

  // A group shows its read-only table, or — while it's being edited — its
  // fields in place with Cancel / Save. `read` is built first, which
  // registers the group's fields.
  // A group's fields as a form — 12 tracks on desktop: a field takes a quarter, a third
  // (default), a half or the whole row.
  const groupFormFields = (group: string) => (
    <Box sx={{ ...editGridSx(3), gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(12, minmax(0, 1fr))' } }}>
      {formFields(group).map((def) => (
        <Box key={def.id} sx={{ gridColumn: def.wide ? '1 / -1' : { md: `span ${def.span ?? 4}` } }}>
          {def.kind === 'address'
            ? addressInput(def)
            : fieldInput(def, label(def.label, def.required ? String(def.id) : undefined), draft[def.id] ?? '', (next) =>
                setDraft((current) => ({ ...current, [def.id]: next }))
              )}
        </Box>
      ))}
    </Box>
  );
  const editable = (group: string, title: string, read: ReactNode, extra?: ReactNode) =>
    editing === group ? (
      <AdminInlineEdit
        saveLabel={`Save ${title}`}
        onCancel={() => setEditing(null)}
        onSave={async () => {
          // New ID images are read as data URLs before saving.
          const images = Object.fromEntries(
            await Promise.all(
              Object.entries(draftImages)
                .filter(([, files]) => files?.length)
                .map(async ([slot, files]) => [slot, await fileToDataUrl((files as File[])[0])])
            )
          ) as Partial<Record<IdImageSlot, string>>;
          const { values, parts } = withSameAddress(draft, draftParts);
          saveFields(registry[group] ?? [], values, parts, images);
          setEditing(null);
          showToast(`${title} saved`);
        }}
      >
        {groupFormFields(group)}
        {extra}
      </AdminInlineEdit>
    ) : (
      read
    );
  // A group heading inside a section, with its own Edit.
  const groupHeading = (group: string, title: string) => (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
      <SubHeading>{title}</SubHeading>
      {editing !== group && <EditButton onClick={() => startEdit(group)} />}
    </Stack>
  );
  // A list's Edit — only when it has entries and isn't open; an empty list has its
  // empty state's Add button instead.
  // Rows shown in a list's table that live elsewhere (read-only here): the Call Report's
  // co-makers sit in the one Co-Maker table, after the ones added on the profile, unlabelled
  // (2026-11-19); the details the Call Report doesn't record read "—".
  const listExtra: Partial<Record<ListKey, Record<string, string>[]>> = {
    comakers: review.callReport.comakerChanges
      .filter((comaker) => comaker.completeName.trim())
      .filter((comaker) => !profile.comakers.some((item) => comakerName(item).toLowerCase() === comaker.completeName.trim().toLowerCase()))
      // The whole universal co-maker (2026-12-28) — every detail shows, not just the name.
      .map(({ completeName: _name, ...comaker }, index) => ({ ...comaker, id: `call-report-${index}` })),
  };
  // One list entry's fields (a row's edit, or a new entry). 12 tracks on desktop: a field's
  // `span`, else the row shared equally (up to 4 per row).
  const entryFields = (key: ListKey, id: string) => {
    const entry = listDraft.find((item) => item.id === id);
    if (!entry) return null;
    return (
              <Box sx={{ ...editGridSx(3), gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(12, minmax(0, 1fr))' } }}>
                {LISTS[key].fields.filter((field) => field.inForm !== false).map((field) => {
                  const setValue = (next: string) =>
                    setListDraft((current) => current.map((item) => (item.id === entry.id ? { ...item, [field.key]: next } : item)));
                  if (field.address)
                    return (
                      <Box key={field.key} sx={{ gridColumn: '1 / -1' }}>
                        <Typography sx={{ ...adminTypographySx.fieldLabel, mb: 1.5 }}>{field.label}</Typography>
                        {addressParts(listParts[entry.id]?.[field.key] ?? EMPTY_ADDRESS, (next) => {
                          setListParts((current) => ({ ...current, [entry.id]: { ...current[entry.id], [field.key]: next } }));
                          setValue(composeAddress(next));
                        })}
                      </Box>
                    );
                  // The collateral number's example follows the type, like the Requirement Checklist's.
                  const placeholder =
                    key === 'collaterals' && field.key === 'refNo' ? (entry.type === 'Real Estate' || !entry.type ? 'e.g. TCT-2024-00981' : 'e.g. Plate / Serial No.') : field.placeholder;
                  const perRow = Math.min(LISTS[key].fields.filter((each) => !each.address && each.inForm !== false).length, 4);
                  return (
                    <Box key={field.key} sx={{ gridColumn: { md: `span ${field.span ?? 12 / perRow}` } }}>
                      {field.file ? (
                        // One file — the admin dropzone; the chosen file is kept as a data URL.
                        <Stack spacing={0.75}>
                          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ minHeight: 24 }}>
                            <Typography sx={adminTypographySx.fieldLabel}>{field.label}</Typography>
                            {entry[field.key] && fileLink(entry[field.key], entry[`${field.key}Name`] || field.label, 'View current')}
                          </Stack>
                          <AdminFileDropzone
                            single
                            files={listFiles[`${entry.id}.${field.key}`] ?? []}
                            label={entry[field.key] ? 'Choose a file to replace it — image or PDF' : 'Choose a file — image or PDF'}
                            onChange={async (files) => {
                              setListFiles((current) => ({ ...current, [`${entry.id}.${field.key}`]: files }));
                              const [picked] = files;
                              const data = picked ? await fileToDataUrl(picked) : '';
                              setListDraft((current) =>
                                current.map((item) =>
                                  item.id === entry.id
                                    ? { ...item, [field.key]: data, [`${field.key}Name`]: picked?.name ?? '', uploadedAt: picked ? new Date().toISOString() : '' }
                                    : item
                                )
                              );
                            }}
                          />
                        </Stack>
                      ) : field.multiline ? (
                        <TextField
                          fullWidth
                          multiline
                          minRows={3}
                          size="small"
                          label={field.label}
                          value={entry[field.key] ?? ''}
                          onChange={(event) => setValue(event.target.value)}
                          sx={adminFieldSx}
                        />
                      ) : field.derive ? (
                        // Worked out from the other fields (e.g. Age from Birthday) — shown, not typed.
                        <TextField
                          fullWidth
                          disabled
                          size="small"
                          label={field.label}
                          value={field.derive(entry)}
                          placeholder="—"
                          InputLabelProps={{ shrink: true }}
                          sx={adminFieldSx}
                        />
                      ) : fieldInput(
                        field.options
                          ? { kind: 'select', options: field.options }
                          : { kind: field.money ? 'money' : (field.kind ?? 'text'), placeholder, suffix: field.suffix },
                        field.label,
                        entry[field.key] ?? '',
                        setValue
                      )}
                    </Box>
                  );
                })}
              </Box>
    );
  };
  // "Add {entry}" beside a list's heading — once it has rows (an empty list has its empty
  // state's Add); hidden while that list's new entry is open, disabled while anything is edited.
  const listAddButton = (key: ListKey) => {
    const hasRows = (profile[key] as unknown[]).length + (listExtra[key]?.length ?? 0) > 0;
    if (!hasRows || rowAddId(key)) return null;
    return <AddButton label={`Add ${LISTS[key].entry}`} disabled={!!editing} onClick={() => startRowAdd(key)} />;
  };
  // A list heading inside a section (Offered Collateral, References, the Trade References' lists) with its Add.
  const listHeading = (key: ListKey, title: string) => (
    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
      <SubHeading>{title}</SubHeading>
      {listAddButton(key)}
    </Stack>
  );

  // A list as a read-only report column table with each row's Edit / Remove (G45).
  const listTable = (key: ListKey, title: string, emptyText = 'Use Add to record one.') => {
    const config = LISTS[key];
    const shown = config.fields.filter((field) => field.inTable !== false);
    const order = config.tableOrder;
    const fields = order ? [...shown].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) : shown;
    const stored = profile[key] as unknown as Record<string, string>[];
    const entries = [...stored, ...(listExtra[key] ?? [])];
    const addId = rowAddId(key);
    const editId = rowEditId(key);
    const addForm = addId && (
      <AdminInlineEdit
        saveLabel={`Add ${config.entry}`}
        saveDisabled={!rowHasValue(addId)}
        onCancel={() => setEditing(null)}
        onSave={() => saveRow(key, title, true)}
      >
        {entryFields(key, addId)}
      </AdminInlineEdit>
    );
    if (!entries.length)
      return (
        addForm || (
          <AdminTableEmptyState
            compact
            icon={config.icon}
            title={config.empty}
            description={emptyText}
            action={<AdminAddEntryButton label={`Add ${config.entry}`} onClick={() => startRowAdd(key)} />}
          />
        )
      );
    return (
      <Stack spacing={1.5}>
      {addForm}
      <FieldColumnTable
        labelColumn={false}
        dashed
        // Edit / Remove for the entries recorded here (the Call Report's co-makers stay read-only).
        rowActions={(index) =>
          index < stored.length ? (
            <Stack direction="row" spacing={0.25}>
              <IconButton
                size="small"
                aria-label={`Edit ${config.entry} ${index + 1}`}
                disabled={!!editing}
                onClick={() => startRowEdit(key, stored[index].id)}
                sx={adminRowIconButtonSx}
              >
                <Iconify icon="solar:pen-bold-duotone" width={18} />
              </IconButton>
              <IconButton
                size="small"
                aria-label={`Remove ${config.entry} ${index + 1}`}
                disabled={!!editing}
                onClick={() => setRowToRemove({ key, id: stored[index].id })}
                sx={adminRowIconButtonSx}
              >
                <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
              </IconButton>
            </Stack>
          ) : null
        }
        // The edit, right under its row — full width, inside the table.
        rowDetail={(index) =>
          editId && stored[index]?.id === editId ? (
            <AdminTableEditPanel
              saveDisabled={!rowHasValue(editId)}
              onCancel={() => setEditing(null)}
              onSave={() => saveRow(key, title, false)}
            >
              {entryFields(key, editId)}
            </AdminTableEditPanel>
          ) : null
        }
        columns={fields.map((field) => field.column ?? field.label)}
        // A column's `width` is its minimum, and the spare room is shared equally, so the
        // columns stay evenly spaced; a list with an address keeps the others at their width
        // and gives the address the rest (it is the long one).
        template={fields
          .map((field) => {
            if (!field.width) return 'minmax(0, 1fr)';
            return fields.some((each) => each.address) ? `${field.width}px` : `minmax(${field.width}px, 1fr)`;
          })
          .join(' ')}
        rows={entries.map((entry) =>
          fields.map((field) => {
            if (field.file) return entry[field.key] ? fileLink(entry[field.key], entry[`${field.key}Name`] || field.label, entry[`${field.key}Name`] || 'View file') : '—';
            const value = field.derive ? field.derive(entry) : (entry[field.key] ?? '');
            const shown = !value
              ? '—'
              : field.money
                ? `₱${Number(value).toLocaleString()}`
                : field.kind === 'date'
                  ? formatProfileDate(value)
                  : field.suffix
                    ? `${value} ${field.suffix}`
                    : value;
            const subLine = field.sub?.(entry);
            return field.sub ? stackedCell(shown, subLine) : shown;
          })
        )}
      />
      </Stack>
    );
  };

  // Promissory notes on file — the Documents' "Promissory Notes" group (2026-11-19: was its own section).
  const promissoryRows: (StepDocument & { added: boolean })[] = profile.promissoryNotes.map((note, index) => ({
    id: note.id,
    step: 'Promissory Notes',
    label: `Promissory Note ${index + 1}`,
    fileName: note.fileName,
    href: note.file || null,
    uploadedAt: note.uploadedAt || null,
    uploadedBy: note.uploadedBy,
    remarks: note.remarks,
    added: true,
  }));
  const promissoryIds = new Set(promissoryRows.map((row) => row.id));
  // Every file uploaded in the steps, then the documents added here (Documents section).
  const stepDocuments = collectStepDocuments(application, review);
  // Added on the profile comes first (newest first), then the steps' files in the steps' order, the promissory notes last.
  const allDocuments: (StepDocument & { added: boolean })[] = [
    ...profile.addedDocuments
      .filter((doc) => doc.file)
      .slice()
      .reverse()
      .map((doc) => ({
        id: doc.id,
        step: 'Added on the profile',
        label: doc.name || 'Document',
        fileName: doc.fileName,
        href: doc.file,
        uploadedAt: doc.uploadedAt,
        uploadedBy: doc.uploadedBy,
        remarks: doc.remarks,
        added: true,
      })),
    ...stepDocuments.map((doc) => ({ ...doc, added: false })),
    ...promissoryRows,
  ];
  // "Promissory Note" is a suggestion too — saved under that name it joins the promissory notes.
  const documentNameOptions = ['Promissory Note', ...DOCUMENT_NAME_SUGGESTIONS, ...profile.addedDocuments.map((doc) => doc.name)]
    .filter((name, index, names) => name && names.indexOf(name) === index)
    .sort((a, b) => a.localeCompare(b));
  const openAddDocument = () => {
    setNewDocument({ name: '', remarks: '', file: '', fileName: '' });
    setNewDocumentFiles([]);
  };
  const saveNewDocument = () => {
    if (!newDocument?.name.trim() || !newDocument.file) return;
    const added = { id: crypto.randomUUID(), ...newDocument, name: newDocument.name.trim(), uploadedAt: new Date().toISOString(), uploadedBy: officer };
    // Named "Promissory Note" → it joins the promissory notes (their group in Documents).
    if (/^promissory notes?$/i.test(added.name)) {
      const note = { id: added.id, remarks: added.remarks.trim(), file: added.file, fileName: added.fileName, uploadedAt: added.uploadedAt, uploadedBy: added.uploadedBy };
      setApplicationProfile((current) => ({
        ...current,
        promissoryNotes: [...current.promissoryNotes, note],
        audit: [...current.audit, auditEntry('promissoryNotes', 'Promissory note added', '', note.fileName)],
      }));
      setNewDocument(null);
      setNewDocumentFiles([]);
      showToast('Promissory note added');
      return;
    }
    setApplicationProfile((current) => ({
      ...current,
      addedDocuments: [...current.addedDocuments, added],
      audit: [...current.audit, auditEntry('addedDocuments', 'Document added', '', `${added.name} (${added.fileName})`)],
    }));
    setNewDocument(null);
    setNewDocumentFiles([]);
    showToast('Document added');
  };
  const deleteDocument = (docId: string) => {
    const target = profile.addedDocuments.find((doc) => doc.id === docId);
    if (!target) return;
    setApplicationProfile((current) => ({
      ...current,
      addedDocuments: current.addedDocuments.filter((doc) => doc.id !== docId),
      audit: [...current.audit, auditEntry('addedDocuments', 'Document deleted', target.name || target.fileName, '')],
    }));
    showToast('Document deleted', 'deleted');
  };

  const deleteNote = (noteId: string) => {
    const target = profile.promissoryNotes.find((note) => note.id === noteId);
    if (!target) return;
    setApplicationProfile((current) => ({
      ...current,
      promissoryNotes: current.promissoryNotes.filter((note) => note.id !== noteId),
      audit: [...current.audit, auditEntry('promissoryNotes', 'Promissory note deleted', target.fileName, '')],
    }));
    showToast('Promissory note deleted', 'deleted');
  };

  const facility = LOAN_FACILITY_OPTIONS.find((option) => option.value === review.callReport.proposedFacilityProduct)?.label ?? '';
  const id = encodeURIComponent(signUpData.email);
  const lastChange = profile.audit.length ? profile.audit[profile.audit.length - 1].at : null;
  const open = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

  // Every report of this application; available once its step has started.
  // Reports (2026-12-28): the list (side panel in Layout 1, right column in Layout 2) has every report;
  // each opens on its own in a dialog with the blue report header — no new tabs; each has content
  // (sample data where a step is blank).
  const openReport = (key: string) => setReportKey(key);

  const activity = buildActivityLog({
    submittedAt: application.submittedAt ?? null,
    stepLabels: STEP_LABELS,
    stepStarted: review.stepTimestamps,
    stepCompleted: review.stepCompletedAt,
    callReport: {
      submittedAt: review.callReport.callReportSubmittedAt,
      approvedAt: review.callReport.callReportApprovedAt,
      approvedBy: review.callReport.callReportApprovedBy,
    },
    creditScoring: {
      submittedAt: review.creditScoring.submittedAt,
      decidedAt: review.creditScoring.decidedAt,
      decidedBy: review.creditScoring.decidedBy,
      status: review.creditScoring.approvalStatus,
    },
    creditApproval: {
      submittedAt: review.creditApproval.submittedAt,
      decidedAt: review.creditApproval.decidedAt,
      decidedBy: review.creditApproval.decidedBy,
      decision: review.creditApproval.decision,
    },
    decisions: review.decisionHistory,
    edits: [...profile.audit, ...borrower.audit],
  });
  const stamp = (iso: string) =>
    `${formatAdminDate(iso)} · ${new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;

  // Reports and Activity Log — in dialogs (Layout 1) or at the side (Layout 2).
  const reportsList = (
    <Stack spacing={0.25}>
      {REPORT_LIST.map((report) => (
        <ButtonBase
          key={report.key}
          onClick={() => openReport(report.key)}
          sx={{ justifyContent: 'space-between', gap: 1, px: 1.25, py: 0.9, borderRadius: '10px', textAlign: 'left', '&:hover': { bgcolor: '#FAFBFD' } }}
        >
          <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>{report.label}</Typography>
          <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', whiteSpace: 'nowrap' }}>View ›</Typography>
        </ButtonBase>
      ))}
    </Stack>
  );
  const activityList = (limit?: number) =>
    activity.length ? (
      <Stack>
        {(limit ? activity.slice(0, limit) : activity).map((entry, index) => (
          <Stack key={`${entry.at}-${index}`} direction="row" spacing={1.25} sx={{ py: 1, borderBottom: '1px solid #EEF0F5', '&:last-of-type': { borderBottom: 0 } }}>
            <Box sx={{ width: 8, height: 8, mt: 0.7, borderRadius: '50%', flexShrink: 0, bgcolor: TONE_COLORS[entry.tone].text }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>{entry.title}</Typography>
              <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
                {[entry.detail, stamp(entry.at)].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
    ) : (
      <Typography sx={{ fontSize: 13, color: '#8891A6' }}>No activity yet.</Typography>
    );
  const sideCaption = (text: string) => (
    <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#8891A6', mb: 1 }}>
      {text}
    </Typography>
  );

  const flagged = (tab: ProfileTab) => requiredTabs.has(tab) && missingIn(tab) > 0;
  // A green check on a complete section: a required one with nothing missing, a list
  // with at least one entry; Personal Information comes from the application itself.
  const required = (tab: ProfileTab) => ({ flag: flagged(tab), done: !flagged(tab) });
  const listDone = (count: number) => ({ done: count > 0 });
  const navItems = [
    {
      id: sectionId('application-info'),
      label: 'Application Information',
      flag: flagged('application-info') || flagged('collateral'),
      done: !flagged('application-info') && !flagged('collateral'),
    },
    { id: sectionId('borrower'), label: isBusiness ? 'Borrower Profile' : 'Personal Information', done: true },
    ...(isBusiness
      ? [
          { id: sectionId('business'), label: 'Business Information', ...required('business') },
          { id: sectionId('trade-references'), label: 'Trade References', ...required('trade-references') },
        ]
      : [
          { id: sectionId('work-info'), label: 'Work Information', ...required('work-info') },
          // A personal borrower's own business — checked once it has a name.
          { id: sectionId('business'), label: 'Business Information', done: !!profile.businessName.trim() },
          { id: sectionId('trade-references'), label: 'Trade References', ...listDone(profile.topCustomers.length + profile.topSuppliers.length + profile.tradeReferences.length) },
          // Work Information, then Spouse Information (2026-11-26).
          { id: sectionId('spouse'), label: 'Spouse Information', done: true },
        ]),
    { id: sectionId('loans'), label: 'Loans', ...listDone(profile.loans.length) },
    ...(isBusiness ? [] : [{ id: sectionId('credit-cards'), label: 'Credit Cards', ...listDone(profile.creditCards.length) }]),
    { id: sectionId('deposits'), label: 'Deposits', ...listDone(profile.deposits.length) },
    ...(isBusiness ? [] : [{ id: sectionId('co-maker'), label: 'Co-Maker', ...listDone(profile.comakers.length + (listExtra.comakers?.length ?? 0)) }]),
    { id: sectionId('documents'), label: 'Documents', ...listDone(allDocuments.length) },
  ];

  const scroll = (tab: ProfileTab) => document.getElementById(sectionId(tab))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Trade References (2026-11-26) — the staging tab: Top Customer, Top Supplier, Business
  // Reference; each list with its own Edit (an empty one has its Add). Under Business Information.
  const tradeList = (key: 'topCustomers' | 'topSuppliers' | 'tradeReferences', title: string) => (
    <>
      {listHeading(key, title)}
      {listTable(key, title)}
    </>
  );
  const tradeReferencesSection = () => (
    <Section id={sectionId('trade-references')} title="Trade References" badge={badgeFor('trade-references')}>
      {tradeList('topCustomers', 'Top Customer')}
      {tradeList('topSuppliers', 'Top Supplier')}
      {tradeList('tradeReferences', 'Business Reference')}
    </Section>
  );

  // Business Information (2026-11-26) — like the staging Business tab: Business Details,
  // Contact Details, Business Address Details — one Edit in the header for all three. Every
  // loan type: the business loan's business, or a personal borrower's own. The tables are
  // built first either way (that registers the fields).
  const businessInformation = () => {
              const businessDetails = (
                <FieldTable>
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusiness.cell('businessName', 'Business Name'), fBusiness.auto('business-owner', 'Business Owner', fullName, 'application')]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusiness.auto('business-type', 'Type of Business', fin?.businessType ?? '', 'application'), fBusiness.cell('yearsInOperation', 'Years in Operation', false, { kind: 'integer', suffix: 'years' })]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusiness.borrowerCell('secDtiRegNo', 'SEC / DTI Registration No.'), fBusiness.borrowerCell('secDateRegistered', 'SEC / DTI Date Registered', 'date')]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusiness.borrowerCell('secDateExpiration', 'SEC / DTI Expiry Date', 'date'), fBusiness.borrowerCell('sssUmidNo', 'UMID / SSS No.')]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusiness.auto('business-tin', 'TIN', personal?.tinNumber ?? '', 'application', true, { kind: 'tin' }), fBusiness.selectCell('withActiveCheck', 'With Active Check', YES_NO_OPTIONS)]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusiness.cell('businessRegEmployees', 'No. of Reg. Employees', false, { kind: 'integer' }), fBusiness.cell('businessContrEmployees', 'No. of Contr. Employees', false, { kind: 'integer' })]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusiness.selectCell('businessUnionized', 'Unionized?', YES_NO_OPTIONS), fBusiness.borrowerCell('companyWebsite', 'Business Website', { placeholder: 'www.example.com' })]} />
                </FieldTable>
              );
              const businessContact = (
                <FieldTable>
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusinessContact.cell('businessMobile', 'Mobile Number', false, { kind: 'mobile' }), fBusinessContact.cell('businessTel', 'Tel. No.', false, { placeholder: '(02) 8123 4567' })]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusinessContact.cell('businessEmail', 'Email Address', false, { kind: 'email', placeholder: 'name@company.com' })]} />
                </FieldTable>
              );
              const businessAddressTable = (
                <FieldTable>
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusinessAddress.cell('businessAddress', 'Business Address', false, { kind: 'address', wide: true })]} />
                  <FieldTableRow labelWidth={labelWidth} pairs={[fBusinessAddress.selectCell('businessAddressType', 'Address Type', ADDRESS_TYPES, { partOf: 'businessAddress' }), fBusinessAddress.selectCell('businessAddressInsured', 'Address is Insured', YES_NO_OPTIONS, { partOf: 'businessAddress' })]} />
                </FieldTable>
              );
              const groups = ['business', 'business-contact', 'business-address'];
              return (
                <Section
                  id={sectionId('business')}
                  title="Business Information"
                  badge={badgeFor('business')}
                  onEdit={editing === BUSINESS_EDIT ? undefined : () => startGroupsEdit(BUSINESS_EDIT, groups)}
                >
                  {editing === BUSINESS_EDIT ? (
                    <AdminInlineEdit
                      saveLabel="Save Business Information"
                      onCancel={() => setEditing(null)}
                      onSave={() => {
                        saveFields(groups.flatMap((group) => registry[group] ?? []), draft, draftParts, {});
                        setEditing(null);
                        showToast('Business Information saved');
                      }}
                    >
                      <Stack spacing={2}>
                        <SubHeading>Business Details</SubHeading>
                        {groupFormFields('business')}
                        <SubHeading>Contact Details</SubHeading>
                        {groupFormFields('business-contact')}
                        <SubHeading>Business Address Details</SubHeading>
                        {groupFormFields('business-address')}
                      </Stack>
                    </AdminInlineEdit>
                  ) : (
                    <>
                      <SubHeading>Business Details</SubHeading>
                      {businessDetails}
                      <SubHeading>Contact Details</SubHeading>
                      {businessContact}
                      <SubHeading>Business Address Details</SubHeading>
                      {businessAddressTable}
                    </>
                  )}
                </Section>
              );
              };

  return (
    <Container
      maxWidth={false}
      // Layout 1 has no side column, so it keeps a narrower, centred page.
      sx={{ ...adminPageSx, px: { xs: 2, md: 4 }, ...(layout === 'buttons' && { maxWidth: 1360, mx: 'auto' }) }}
    >
      {toastElement}
      <AdminImagePreviewDialog open={!!imagePreview} onClose={() => setImagePreview(null)} src={imagePreview?.src ?? null} images={imagePreview?.images} title={imagePreview?.name ?? ''} />
      {/* Back sits above the columns so Sections, the profile and the side column line up. */}
      <Button
        onClick={() => {
          window.close();
          router.back();
        }}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={16} />}
        sx={{ mb: 1.25, fontSize: 13, fontWeight: 600, color: '#5A6273', px: 0, minHeight: 'auto', py: 0.25, '&:hover': { color: '#1C2A6E', bgcolor: 'transparent' } }}
      >
        Back
      </Button>
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          alignItems: 'start',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            // 232px: the longest name ("Application Information") + its check on one line.
            md: '232px minmax(0, 1fr)',
            lg: layout === 'side' ? '232px minmax(0, 1fr) 300px' : '232px minmax(0, 1fr)',
          },
        }}
      >
      {/* Left — Sections (a red dot marks a section with something missing). */}
      <Box sx={{ position: { md: 'sticky' }, top: { md: 92 } }}>
        <AdminSectionNav items={navItems} />
      </Box>

      {/* Centre — the report-style profile. */}
      <Box sx={{ minWidth: 0 }}>
      <ResultPageHeader
        hideBack
        // A record, not a generated report: when it was last changed.
        stamp={{ label: 'Updated', at: lastChange ?? application.submittedAt ?? null }}
        compact
        // The application itself, by its number (e.g. "Application PGFC-141357").
        title={`Application ${getLoanNumber(signUpData.email)}`}
        action={
          // Same place and look as the report pages' export button — this one works.
          <Tooltip title="Download PDF">
            <IconButton
              aria-label="Download PDF"
              onClick={() => open(paths.admin.applicationProfilePrint(id))}
              sx={{
                px: 1.5,
                color: 'rgba(255,255,255,0.85)',
                border: '1px solid rgba(255,255,255,0.25)',
                borderRadius: '10px',
                '&:hover': { color: 'common.white', borderColor: 'rgba(255,255,255,0.5)', bgcolor: 'rgba(255,255,255,0.08)' },
              }}
            >
              <Iconify icon="solar:file-download-bold-duotone" width={17} />
            </IconButton>
          </Tooltip>
        }
      />
      <Stack
        spacing={3}
        sx={{ ...adminCardSx, p: { xs: 2.5, sm: 3.5, md: 4.5 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}
      >
        {/* The applicant on one compact line (picked from five layouts):
            name + current step, then App No. · loan type · officer; actions
            at the right. Email and mobile are in the Borrower Profile below. */}
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
            {/* Same icon tile as the Application Details card (Initial Credit Checking). */}
            <Box sx={{ width: 52, height: 52, borderRadius: '16px', bgcolor: '#EEF1FE', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <Iconify icon="solar:clipboard-list-bold-duotone" width={25} sx={{ color: '#3448B0' }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                {/* Opens the Applicant Profile, like the name on the Application Details card. */}
                <Typography
                  component={RouterLink}
                  href={paths.admin.applicantProfile(id)}
                  sx={{
                    ...adminTypographySx.cardTitle,
                    textDecoration: 'none',
                    '&:hover': { color: '#1C2A6E', textDecoration: 'underline' },
                  }}
                >
                  {fullName}
                </Typography>
                <StatusBadge tone={stage.tone} label={`Currently at ${stage.label}`} />
              </Stack>
              <Typography sx={adminTypographySx.denseSubtitle}>
                <b>{getLoanNumber(signUpData.email)}</b> · {status.context.isBusinessLoan ? 'Business Loan' : 'Personal Loan'} ·
                Officer <b>{application.assignedOfficer ?? '—'}</b>
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
            {/* The application itself, at the step it is on now (2026-11-19). */}
            <Button
              size="small"
              variant="outlined"
              component={RouterLink}
              href={stage.href(id)}
              startIcon={<Iconify icon="solar:document-text-bold-duotone" width={16} />}
              sx={outlinedNavyButtonSx}
            >
              View Application
            </Button>
            <Button
              size="small"
              variant="outlined"
              onClick={() => setNotesOpen(true)}
              startIcon={<Iconify icon="solar:notes-bold-duotone" width={16} />}
              sx={outlinedNavyButtonSx}
            >
              Officer Notes
            </Button>
            {layout === 'buttons' && (
              <>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setReportsOpen(true)}
                  startIcon={<Iconify icon="solar:documents-bold-duotone" width={16} />}
                  sx={outlinedNavyButtonSx}
                >
                  Reports
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setActivityOpen(true)}
                  startIcon={<Iconify icon="solar:history-bold-duotone" width={16} />}
                  sx={outlinedNavyButtonSx}
                >
                  Activity Log
                </Button>
              </>
            )}
          </Stack>
        </Stack>

        {/* Progress and what's still needed before Credit Scoring. */}
        <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD' }}>
          <Stack direction="row" alignItems="center" spacing={1.75} flexWrap="wrap" useFlexGap>
            <Typography sx={{ fontSize: 12.5, color: '#8891A6', whiteSpace: 'nowrap' }}>
              Application Profile{' '}
              <Box component="b" sx={{ color: '#14172A' }}>
                {status.percent}%
              </Box>{' '}
              complete
            </Typography>
            <LinearProgress
              variant="determinate"
              value={status.percent}
              sx={{
                flex: 1,
                minWidth: 80,
                height: 6,
                borderRadius: 999,
                bgcolor: '#EEF0F5',
                '& .MuiLinearProgress-bar': { bgcolor: status.missing.length ? '#3448B0' : '#12B76A' },
              }}
            />
            <Typography sx={{ fontSize: 12.5, color: '#8891A6', whiteSpace: 'nowrap' }}>
              {status.missing.length ? (
                <>
                  <Box component="b" sx={{ color: '#14172A' }}>
                    {status.missing.length}
                  </Box>{' '}
                  needed before Credit Scoring
                </>
              ) : (
                <Box component="b" sx={{ color: '#0C8A4F' }}>
                  Ready for Credit Scoring
                </Box>
              )}
            </Typography>
          </Stack>
          {status.missing.length > 0 && (
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mt: 1.25 }}>
              <Typography sx={{ fontSize: 12, color: '#8891A6' }}>Missing:</Typography>
              {status.missing.map((item) => (
                <Button
                  key={item.key}
                  size="small"
                  onClick={() => scroll(item.tab)}
                  sx={{ minWidth: 0, px: 1.25, py: 0.25, borderRadius: '999px', bgcolor: '#FEF0D6', color: '#B36A05', fontSize: 12, fontWeight: 600, textTransform: 'none', '&:hover': { bgcolor: '#FDE6BD' } }}
                >
                  {item.label}
                </Button>
              ))}
            </Stack>
          )}
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1.25 }}>
            <Iconify icon="solar:link-round-bold-duotone" width={14} sx={{ color: '#B0B8CC' }} />
            <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>
              Filled from an earlier step — hover to see where, click to open it. Use Edit on a section to change its
              details; every change is kept with who made it and when.
            </Typography>
          </Stack>
        </Box>

        <Section
          id={sectionId('application-info')}
          title="Application Information"
          badge={badgeFor(['application-info', 'collateral'])}
          // One Edit for the whole section, in its header (2026-11-26).
          onEdit={editing === APP_INFO_EDIT ? undefined : () => startAppInfoEdit()}
        >
          {/* Like the staging app's Application Info tab: Loan Information, then Offered Collateral.
              The read-only table is built first either way, which registers the fields. */}
          {(() => {
            const loanTable = (
              <FieldTable>
                {/* The four editable fields on one line in the form (span 3 of 12 each, 2026-11-27). */}
                <FieldTableRow labelWidth={labelWidth} pairs={[fInfo.selectCell('branch', 'Branch', SAMPLE_BRANCH_OPTIONS, { span: 3 }), fInfo.selectCell('industryType', 'Industry Type', SAMPLE_INDUSTRY_OPTIONS, { span: 3 })]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fInfo.auto('loan-facility', 'Loan Facility', facility, 'Call Report', false), fInfo.auto('desired-loan-amount', 'Desired Loan Amount', fin ? `₱${Number(fin.desiredLoanAmount).toLocaleString()}` : '', 'application', false)]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fInfo.auto('desired-terms', 'Desired Terms', fin ? `${fin.loanTermMonths} months` : '', 'application', false), fInfo.auto('loan-purpose', 'Loan Purpose', fin?.loanPurpose ?? '', 'application', false)]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fInfo.cell('aveSalesIncome', 'Ave. Sales Income', true, { span: 3 }), fInfo.selectCell('otherSourceOfFunds', 'Other Source of Funds', INCOME_SOURCE_TYPES, { span: 3 })]} />
              </FieldTable>
            );
            return editing === APP_INFO_EDIT ? (
              <AdminInlineEdit
                saveLabel="Save Application Information"
                onCancel={() => setEditing(null)}
                onSave={() => {
                  saveFields(registry['application-info'] ?? [], draft, draftParts, {});
                  setEditing(null);
                  showToast('Application Information saved');
                }}
              >
                <Stack spacing={2}>
                  <SubHeading>Loan Information</SubHeading>
                  {groupFormFields('application-info')}
                </Stack>
              </AdminInlineEdit>
            ) : (
              <>
                <SubHeading>Loan Information</SubHeading>
                {loanTable}
              </>
            );
          })()}
          <Box id={sectionId('collateral')} sx={{ scrollMarginTop: 96 }} />
          {listHeading('collaterals', 'Offered Collateral')}
          {listTable('collaterals', 'Offered Collateral', status.context.hasCollateral ? undefined : 'No collateral was offered on this application. Use Add to record one.')}
        </Section>

        {isBusiness ? (
          <Section
            id={sectionId('borrower')}
            title="Borrower Profile"
            onEdit={editing === 'borrower' ? undefined : () => startEdit('borrower')}
          >
            {editable(
              'borrower',
              'Borrower Profile',
              <FieldTable>
                {/* The business's own details (type, SEC / DTI, SSS / UMID, TIN, website) moved to
                    Business Information (2026-11-26). */}
                <FieldTableRow labelWidth={labelWidth} pairs={[fBorrowerBiz.borrowerCell('cisNo', 'CIS No.'), fBorrowerBiz.auto('discovery', 'Discovery', personal?.referralSource ?? '', 'application', true, { kind: 'select', options: REFERRAL_SOURCES })]} />
              </FieldTable>
            )}
          </Section>
        ) : (
          // The borrower's own details (Borrower Profile) — kept with the person
          // across applications; each group has its own Edit, in place.
          // One Edit in the header for the borrower's details (2026-11-27): Personal Information,
          // Contact Details, Addresses and Presented IDs together, one Save. The tables are built
          // first either way (that registers the fields).
          (() => {
            const personalTable = (
              <FieldTable>
                <FieldTableRow labelWidth={labelWidth} pairs={[['Name', <AdminCellAuto key="value" ariaLabel="Name" value={fullName} source="application" sourceUrl={paths.admin.fullApplication(id)} />], fPersonal.borrowerCell('cisNo', 'CIS No.')]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fPersonal.auto('birthday', 'Birthdate', personal?.birthday ?? '', 'application', true, { kind: 'date' }), fPersonal.borrowerCell('birthplace', 'Birthplace')]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fPersonal.auto('civil-status', 'Civil Status', personal?.civilStatus ?? '', 'application', true, { kind: 'select', options: CIVIL_STATUSES }), fPersonal.borrowerCell('citizenship', 'Citizenship')]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fPersonal.auto('gender', 'Gender', personal?.gender ?? '', 'application', true, { kind: 'select', options: GENDERS }), fPersonal.borrowerCell('mothersMaidenName', "Mother's Maiden Name")]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fPersonal.auto('tin', 'TIN', personal?.tinNumber ?? '', 'application', true, { kind: 'tin' }), fPersonal.auto('discovery', 'Discovery', personal?.referralSource ?? '', 'application', true, { kind: 'select', options: REFERRAL_SOURCES })]} />
              </FieldTable>
            );
            const contactTable = (
              <FieldTable>
                <FieldTableRow labelWidth={labelWidth} pairs={[fContact.auto('mobile-no', 'Mobile Number', signUpData.mobile ? `+63 ${signUpData.mobile}` : '', 'application', true, { kind: 'mobile' }), fContact.borrowerCell('landlineNo', 'Tel. Number', { placeholder: '(02) 8123 4567' })]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fContact.auto('email-address', 'Email Address', signUpData.email, 'application', false)]} />
              </FieldTable>
            );
            const addressesTable = (
              <FieldTable>
                <FieldTableRow labelWidth={labelWidth} pairs={[fAddresses.borrowerCell('permanentAddress', 'Permanent Address', { kind: 'address', wide: true })]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fAddresses.borrowerSelect('permanentAddressType', 'Address Type', ADDRESS_TYPES, { partOf: 'borrower.permanentAddress' }), fAddresses.borrowerSelect('permanentAddressInsured', 'Address is Insured', YES_NO_OPTIONS, { partOf: 'borrower.permanentAddress' })]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fAddresses.auto('residential-address', 'Residential Address', residentialAddress, 'application', true, { kind: 'address', wide: true })]} />
                <FieldTableRow labelWidth={labelWidth} pairs={[fAddresses.borrowerSelect('residentialAddressType', 'Address Type', ADDRESS_TYPES, { partOf: 'residential-address' }), fAddresses.borrowerSelect('residentialAddressInsured', 'Address is Insured', YES_NO_OPTIONS, { partOf: 'residential-address' })]} />
              </FieldTable>
            );
            const idsTable = (
              <FieldColumnTable
        labelColumn={false}
        dashed
                // ID Type with its number under it; Type gets the room so "PhilSys / National ID" stays on one line.
                columns={['Category', 'ID Type / No.', 'Expiry', 'Image']}
                template="minmax(0, 1fr) minmax(0, 1.9fr) minmax(0, 0.9fr) minmax(0, 0.9fr)"
                rows={[
                  [
                    'Primary',
                    <Stack key="id" spacing={0.25}>
                      {flush(fIds.auto('primary-id', 'Primary ID Type', personal?.idType ?? '', 'application', true, { kind: 'select', options: ID_TYPES })[1])}
                      {flush(fIds.auto('primary-id-no', 'Primary ID No.', personal?.idNumber ?? '', 'application')[1])}
                    </Stack>,
                    flush(fIds.borrowerCell('primaryIdExpiry', 'Primary ID Expiry', 'date')[1]),
                    idImageLinks('primary'),
                  ],
                  [
                    'Secondary',
                    <Stack key="id" spacing={0.25}>
                      {flush(fIds.borrowerCell('secondaryIdType', 'Secondary ID Type', { kind: 'select', options: ID_TYPES })[1])}
                      {flush(fIds.borrowerCell('secondaryIdNo', 'Secondary ID No.')[1])}
                    </Stack>,
                    flush(fIds.borrowerCell('secondaryIdExpiry', 'Secondary ID Expiry', 'date')[1]),
                    idImageLinks('secondary'),
                  ],
                  ['Selfie with ID', flush(<AdminCellValue value="" />), flush(<AdminCellValue value="" />), selfieLink],
                ]}
              />
            );
            const groups = ['personal', 'contact', 'addresses', 'ids'];
            return (
              <Section
                id={sectionId('borrower')}
                title="Personal Information"
                badge={<StatusBadge tone="neutral" label="Borrower" />}
                onEdit={editing === BORROWER_EDIT ? undefined : () => startGroupsEdit(BORROWER_EDIT, groups)}
              >
                {editing === BORROWER_EDIT ? (
                  <AdminInlineEdit
                    saveLabel="Save Personal Information"
                    onCancel={() => setEditing(null)}
                    onSave={async () => {
                      // New ID images are read as data URLs before saving.
                      const images = Object.fromEntries(
                        await Promise.all(
                          Object.entries(draftImages)
                            .filter(([, files]) => files?.length)
                            .map(async ([slot, files]) => [slot, await fileToDataUrl((files as File[])[0])])
                        )
                      ) as Partial<Record<IdImageSlot, string>>;
                      const same = withSameAddress(draft, draftParts);
                      saveFields(groups.flatMap((group) => registry[group] ?? []), same.values, same.parts, images);
                      setEditing(null);
                      showToast('Personal Information saved');
                    }}
                  >
                    <Stack spacing={2}>
                      <SubHeading>Personal Information</SubHeading>
                      {groupFormFields('personal')}
                      <SubHeading>Contact Details</SubHeading>
                      {groupFormFields('contact')}
                      <SubHeading>Addresses</SubHeading>
                      {groupFormFields('addresses')}
                      <SubHeading>Presented IDs</SubHeading>
                      {groupFormFields('ids')}
                      {idImagesEditor()}
                    </Stack>
                  </AdminInlineEdit>
                ) : (
                  <>
                    <SubHeading>Personal Information</SubHeading>
                    {personalTable}
                    <Box id={sectionId('contact')} sx={{ scrollMarginTop: 96 }} />
                    <SubHeading>Contact Details</SubHeading>
                    {contactTable}
                    <Box id={sectionId('addresses')} sx={{ scrollMarginTop: 96 }} />
                    {/* Permanent, then Residential (with "Same as Permanent Address" in the form). */}
                    <SubHeading>Addresses</SubHeading>
                    {addressesTable}
                    <Box id={sectionId('ids')} sx={{ scrollMarginTop: 96 }} />
                    <SubHeading>Presented IDs</SubHeading>
                    {idsTable}
                  </>
                )}
              </Section>
            );
          })()
        )}

        {isBusiness ? (
          <>
            {businessInformation()}

            {/* Under Business Information (2026-11-26; Representative removed 2026-11-27). */}
            {tradeReferencesSection()}
          </>
        ) : (
          <>
          {/* Like the staging app's Work Info tab: the borrower's work, then References — one Edit
              in the header for both (2026-11-26). The table is built first either way (registers the fields). */}
          {(() => {
            const workTable = (
                  <FieldTable>
                    {/* Same order as the staging Work Info form; `span` sets each field's width in the edit form. */}
                    <FieldTableRow labelWidth={labelWidth} pairs={[fWork.auto('employment-status', 'Employment Status', fin?.employmentStatus ?? '', 'application', true, { kind: 'select', options: EMPLOYMENT_STATUSES, span: 3 }), fWork.selectCell('employmentType', 'Employment Type', EMPLOYMENT_TYPES, { span: 3 })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fWork.cell('position', 'Department & Job Title', false, { span: 6 }), fWork.cell('employerName', 'Employer / Business Name', false, { span: 6 })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fWork.cell('employerContact', 'Office Landline No.', false, { placeholder: '(02) 8123 4567', span: 3 }), fWork.cell('officeEmail', 'Office E-mail', false, { kind: 'email', placeholder: 'name@company.com', span: 3 })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fWork.cell('employerAddress', 'Employer / Company Address', false, { wide: true })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fWork.auto('annual-gross-income', 'Annual Gross Income', fin ? String(Number(fin.monthlyIncome) * 12) : '', 'application', true, { kind: 'money', span: 6 }), fWork.cell('yearsEmployed', 'Length of Service / Operation', false, { kind: 'integer', suffix: 'years', span: 6 })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fWork.cell('regEmployees', 'No. of Reg. Employees', false, { kind: 'integer' }), fWork.cell('contrEmployees', 'No. of Contr. Employees', false, { kind: 'integer' })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fWork.selectCell('unionized', 'Unionized?', YES_NO_OPTIONS)]} />
                  </FieldTable>
            );
            return (
              <Section
                id={sectionId('work-info')}
                title="Work Information"
                badge={badgeFor('work-info')}
                onEdit={editing === WORK_EDIT ? undefined : () => startWorkEdit()}
              >
                {editing === WORK_EDIT ? (
                  <AdminInlineEdit
                    saveLabel="Save Work Information"
                    onCancel={() => setEditing(null)}
                    onSave={() => {
                      saveFields(registry['work-info'] ?? [], draft, draftParts, {});
                      setEditing(null);
                      showToast('Work Information saved');
                    }}
                  >
                    <Stack spacing={2}>
                      <SubHeading>Borrower&apos;s Work Information</SubHeading>
                      {groupFormFields('work-info')}
                    </Stack>
                  </AdminInlineEdit>
                ) : (
                  <>
                    <SubHeading>Borrower&apos;s Work Information</SubHeading>
                    {workTable}
                  </>
                )}
                {listHeading('references', 'References')}
                {listTable('references', 'References')}
              </Section>
            );
          })()}
          {/* A personal borrower's own business, too (2026-11-26) — with its Representative and
              Trade References under it. */}
          {businessInformation()}
          {tradeReferencesSection()}
          </>
        )}

        {/* Spouse Information (2026-11-26; after Work Information): every spouse detail in one section — the spouse's
            details (contact, addresses) and work — with one Edit in the header for both.
            Personal loans only. The tables are built first either way, which registers the fields. */}
        {!isBusiness &&
          (() => {
            const spouseDetails = (
                  <FieldTable>
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.auto('spouse', "Spouse's Name", spouseName, 'application'), fSpouse.auto('spouse-birthday', 'Birthdate', personal?.spouseBirthday ?? '', 'application', true, { kind: 'date' })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.borrowerCell('spouseBirthplace', 'Birthplace'), fSpouse.borrowerCell('spouseCitizenship', 'Citizenship')]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.borrowerCell('spouseMothersMaidenName', "Mother's Maiden Name"), fSpouse.borrowerCell('spouseMobile', 'Mobile Number', { kind: 'mobile' })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.borrowerCell('spouseTel', 'Tel. Number', { placeholder: '(02) 8123 4567' }), fSpouse.borrowerCell('spouseEmail', 'Email Address', { kind: 'email', placeholder: 'name@example.com' })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.borrowerCell('spousePermanentAddress', 'Permanent Address', { kind: 'address', wide: true })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.borrowerSelect('spousePermanentAddressType', 'Address Type', ADDRESS_TYPES, { partOf: 'borrower.spousePermanentAddress' }), fSpouse.borrowerSelect('spousePermanentAddressInsured', 'Address is Insured', YES_NO_OPTIONS, { partOf: 'borrower.spousePermanentAddress' })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.auto('spouse-address', 'Residential Address', personal?.spouseAddress ?? '', 'application', true, { kind: 'address', wide: true })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouse.borrowerSelect('spouseResidentialAddressType', 'Address Type', ADDRESS_TYPES, { partOf: 'spouse-address' }), fSpouse.borrowerSelect('spouseResidentialAddressInsured', 'Address is Insured', YES_NO_OPTIONS, { partOf: 'spouse-address' })]} />
                  </FieldTable>
            );
            const spouseWork = (
                  <FieldTable>
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouseWork.selectCell('spouseEmploymentStatus', 'Employment Status', EMPLOYMENT_STATUSES, { span: 3 }), fSpouseWork.selectCell('spouseEmploymentType', 'Employment Type', EMPLOYMENT_TYPES, { span: 3 })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouseWork.cell('spouseJobTitle', 'Department & Job Title', false, { span: 6 }), fSpouseWork.cell('spouseEmployer', 'Employer / Business Name', false, { span: 6 })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouseWork.cell('spouseOfficeLandline', 'Office Landline No.', false, { placeholder: '(02) 8123 4567', span: 3 }), fSpouseWork.cell('spouseOfficeEmail', 'Office E-mail', false, { kind: 'email', placeholder: 'name@company.com', span: 3 })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouseWork.cell('spouseEmployerAddress', 'Employer / Company Address', false, { wide: true })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouseWork.cell('spouseAnnualIncome', 'Annual Gross Income', true), fSpouseWork.cell('spouseLengthOfService', 'Length of Service / Operation', false, { kind: 'integer', suffix: 'years' })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouseWork.cell('spouseShipName', 'Shipname (if seafarer)'), fSpouseWork.cell('spouseRegEmployees', 'No. of Reg. Employees', false, { kind: 'integer' })]} />
                    <FieldTableRow labelWidth={labelWidth} pairs={[fSpouseWork.cell('spouseContrEmployees', 'No. of Contr. Employees', false, { kind: 'integer' }), fSpouseWork.selectCell('spouseUnionized', 'Unionized?', YES_NO_OPTIONS)]} />
                  </FieldTable>
            );
            return (
              <Section id={sectionId('spouse')} title="Spouse Information" onEdit={hasSpouse && editing !== SPOUSE_EDIT ? () => startGroupsEdit(SPOUSE_EDIT, ['spouse', 'spouse-work']) : undefined}>
                {!hasSpouse ? (
                  <AdminTableEmptyState compact icon="solar:users-group-two-rounded-bold-duotone" title="No spouse on the application" description="Spouse details show here when the application lists a spouse." />
                ) : editing === SPOUSE_EDIT ? (
                  <AdminInlineEdit
                    saveLabel="Save Spouse Information"
                    onCancel={() => setEditing(null)}
                    onSave={() => {
                      const same = withSameAddress(draft, draftParts);
                      saveFields([...(registry.spouse ?? []), ...(registry['spouse-work'] ?? [])], same.values, same.parts, {});
                      setEditing(null);
                      showToast('Spouse Information saved');
                    }}
                  >
                    <Stack spacing={2}>
                      <SubHeading>Spouse&apos;s Details</SubHeading>
                      {groupFormFields('spouse')}
                      <SubHeading>Spouse&apos;s Work Information</SubHeading>
                      {groupFormFields('spouse-work')}
                    </Stack>
                  </AdminInlineEdit>
                ) : (
                  <>
                    <SubHeading>Spouse&apos;s Details</SubHeading>
                    {spouseDetails}
                    <SubHeading>Spouse&apos;s Work Information</SubHeading>
                    {spouseWork}
                  </>
                )}
              </Section>
            );
          })()}

        <Section id={sectionId('loans')} title="Loans" action={listAddButton('loans')} badge={badgeFor('loans')}>
          {listTable('loans', 'Loans')}
        </Section>

        {!isBusiness && (
          <Section id={sectionId('credit-cards')} title="Credit Cards" action={listAddButton('creditCards')} badge={badgeFor('credit-cards')}>
            {listTable('creditCards', 'Credit Cards')}
          </Section>
        )}

        <Section id={sectionId('deposits')} title="Deposits" action={listAddButton('deposits')} badge={badgeFor('deposits')}>
          {listTable('deposits', 'Deposits')}
        </Section>

        {!isBusiness && (
          // Co-makers added here (the staging Co-Maker form) and the Call Report's, in one table.
          <Section
            id={sectionId('co-maker')}
            title="Co-Maker"
            action={listAddButton('comakers')}
          >
            {listTable('comakers', 'Co-Makers', 'Use Add to record a co-maker for this application.')}
          </Section>
        )}

        {/* Every file uploaded in the steps (read-only here — kept by its step) plus documents added
            on the profile (name, file, remarks). Each can be viewed and downloaded; an added one deleted. */}
        <Section
          id={sectionId('documents')}
          title="Documents"
          badge={<StatusBadge tone="neutral" label={`${allDocuments.length} ${allDocuments.length === 1 ? 'file' : 'files'}`} />}
          action={!newDocument && !!allDocuments.length && <AddButton label="Add Document" onClick={openAddDocument} />}
        >
          {newDocument && (
            <AdminInlineEdit
              saveLabel="Save Document"
              saveDisabled={!newDocument.name.trim() || !newDocument.file}
              onCancel={() => setNewDocument(null)}
              onSave={saveNewDocument}
            >
              <Box sx={{ ...editGridSx(2), gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
                {/* Type to see matching names the app already uses (and names added before); any new name works too. */}
                <Autocomplete
                  freeSolo
                  size="small"
                  options={documentNameOptions}
                  inputValue={newDocument.name}
                  onInputChange={(_, value) => setNewDocument((current) => current && { ...current, name: value })}
                  renderInput={(params) => (
                    <TextField {...params} label="Document Name" placeholder="Type to search, e.g. Certificate of Employment" InputLabelProps={{ ...params.InputLabelProps, shrink: true }} sx={adminFieldSx} />
                  )}
                  ListboxProps={{ style: { fontSize: 13 } }}
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Remarks"
                  placeholder="Optional"
                  value={newDocument.remarks}
                  onChange={(event) => setNewDocument((current) => current && { ...current, remarks: event.target.value })}
                  InputLabelProps={{ shrink: true }}
                  sx={adminFieldSx}
                />
                <Box sx={{ gridColumn: '1 / -1' }}>
                  <AdminFileDropzone
                    single
                    files={newDocumentFiles}
                    label="Choose the file — image or PDF"
                    onChange={async (files) => {
                      setNewDocumentFiles(files);
                      const [picked] = files;
                      const data = picked ? await fileToDataUrl(picked) : '';
                      setNewDocument((current) => current && { ...current, file: data, fileName: picked?.name ?? '' });
                    }}
                  />
                </Box>
              </Box>
            </AdminInlineEdit>
          )}
          {allDocuments.length ? (
            // The shared documents view (also the Legal page's) — search, a card per step, the file list.
            <StepDocumentsBrowser
              documents={allDocuments}
              openSteps={['Added on the profile', 'Promissory Notes']}
              // A promissory note deletes from the notes; any other added document from the documents.
              onDelete={(doc) => (promissoryIds.has(doc.id) ? setNoteToDelete(doc.id) : setDocumentToDelete(doc.id))}
            />
          ) : (
            !newDocument && (
              <AdminTableEmptyState
                compact
                icon="solar:folder-with-files-bold-duotone"
                title="No documents yet"
                description="Files uploaded in the steps show here. Use Add to upload another document with remarks."
                action={<AdminAddEntryButton label="Add Document" onClick={openAddDocument} />}
              />
            )
          )}
        </Section>
        <ConfirmDialog
          open={!!documentToDelete}
          onClose={() => setDocumentToDelete(null)}
          title="Delete this document?"
          content="It is removed from the application's documents. The change is kept in the Activity Log."
          action={
            <Button
              variant="contained"
              sx={confirmDialogActionToneSx.default}
              onClick={() => {
                if (documentToDelete) deleteDocument(documentToDelete);
                setDocumentToDelete(null);
              }}
            >
              Delete
            </Button>
          }
        />

        <ConfirmDialog
          open={!!rowToRemove}
          onClose={() => setRowToRemove(null)}
          title={`Remove this ${rowToRemove ? LISTS[rowToRemove.key].entry.toLowerCase() : 'entry'}?`}
          content="It is removed from the Application Profile. The change is kept in the Activity Log."
          action={
            <Button
              variant="contained"
              sx={confirmDialogActionToneSx.default}
              onClick={() => {
                if (rowToRemove) removeRow(rowToRemove.key, rowToRemove.id, LIST_TITLES[rowToRemove.key]);
                setRowToRemove(null);
              }}
            >
              Remove
            </Button>
          }
        />

        <ConfirmDialog
          open={!!noteToDelete}
          onClose={() => setNoteToDelete(null)}
          title="Delete this promissory note?"
          content="It is removed from the application's promissory notes. The change is kept in the Activity Log."
          action={
            <Button
              variant="contained"
              sx={confirmDialogActionToneSx.default}
              onClick={() => {
                if (noteToDelete) deleteNote(noteToDelete);
                setNoteToDelete(null);
              }}
            >
              Delete
            </Button>
          }
        />
      </Stack>
      </Box>

      {/* Right — Reports and Activity Log (Layout 2). On narrower screens they sit under the profile. */}
      {layout === 'side' && (
        <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 92 }, gridColumn: { md: '2', lg: 'auto' } }}>
          <Box sx={{ ...adminCardSx, p: 2 }}>
            {sideCaption('Reports')}
            {reportsList}
          </Box>
          <Box sx={{ ...adminCardSx, p: 2 }}>
            {sideCaption('Activity Log')}
            {activityList(showAllActivity ? undefined : 5)}
            {activity.length > 5 && (
              <Button size="small" onClick={() => setShowAllActivity((all) => !all)} sx={{ mt: 1, px: 0, minWidth: 0, color: '#1C2A6E', fontWeight: 700, textTransform: 'none' }}>
                {showAllActivity ? 'Show less' : `Show all (${activity.length})`}
              </Button>
            )}
          </Box>
        </Stack>
      )}
      </Box>

      <OfficerNotesDialog open={notesOpen} onClose={() => setNotesOpen(false)} notes={review.creditChecking.notes} />

      {/* Layout 1 — Reports and Activity Log open here. A report opens on its own over the panel. */}
      <AdminSidePanel
        open={reportsOpen}
        onClose={() => setReportsOpen(false)}
        icon="solar:documents-bold-duotone"
        title="Reports"
        subtitle="Every report of this application — open one to view it"
      >
        <Box sx={{ ...adminCardSx, p: 1 }}>{reportsList}</Box>
      </AdminSidePanel>
      <ReportsDialog reportKey={reportKey} onClose={() => setReportKey(null)} />
      <AdminSidePanel
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        icon="solar:history-bold-duotone"
        title="Activity Log"
        subtitle="What happened to this application, newest first"
      >
        <Box sx={{ ...adminCardSx, py: 0.5, px: 2 }}>{activityList()}</Box>
      </AdminSidePanel>
    </Container>
  );
}
