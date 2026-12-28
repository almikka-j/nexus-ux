'use client';

import { useState } from 'react';
import { NumericFormat } from 'react-number-format';

import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Autocomplete from '@mui/material/Autocomplete';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import TableContainer from '@mui/material/TableContainer';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  TONE_COLORS,
  STEP_TONE,
  StatusBadge,
  AiReviewCard,
  adminCardSx,
  adminPageSx,
  adminTypographySx,
  ADMIN_CARD_STACK_SPACING,
  AI_REVIEW_RISK_STYLES,
  outlinedNavyButtonSx,
  iconButtonBorderedSx,
  type SemanticTone,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  AdminTableCard,
  AdminTableEditRow,
  adminRowIconButtonSx,
  adminTableEditingRowSx,
  adminFieldSx,
  FieldTable,
  FieldTableRow,
  FieldColumnTable,
  AdminEntryCard,
  AdminAddEntryButton,
  AdminPreviewCard,
  AdminFormGroupLabel,
  AdminInlineEdit,
  AdminFileDropzone,
  AdminFileTypeBadge,
  AdminTableEmptyState,
  useAdminToast,
} from 'src/components/admin-ui';
import { CollapsibleSection, CollapsibleSectionBadge } from 'src/components/collapsible-section';

import { approvalLetterFields } from './reviews-approval/approval-letter-fields';
import { LegalPreviewDialog } from './legal/legal-preview-dialog';
import { ReportPreviewDialog } from './report-preview-dialog';

import type { LegalDocDraft } from './legal/legal-types';
import { ComakerForm } from './comakers/comaker-form';
import { createComakerEntry, type Comaker } from './comakers/comaker';

// ----------------------------------------------------------------------
// Live showcase of the admin-portal design system — the visual counterpart
// to docs/225-admin-design-system.md. Every primitive here is rendered from
// the real shared tokens/components, so it doubles as a visual check: if a
// primitive renders wrong here, it renders wrong everywhere.
//
// Dev/reference-only, reached from the floating settings popover
// (nav-settings-button.tsx). Not a workflow step, no application state is
// touched. Structural hex literals below mirror docs/225 §4.3.
// ----------------------------------------------------------------------

const DOC_PATH = 'docs/225-admin-design-system.md';

const SEMANTIC_TONES: SemanticTone[] = ['success', 'warning', 'error', 'neutral', 'info'];

const PRINCIPLES: { title: string; body: string }[] = [
  { title: 'Consistency over novelty', body: 'Reach for an existing token/component before inventing a look.' },
  { title: 'Clear information hierarchy', body: 'One card, one concern. Title → subtitle → body. Amounts bold + tabular.' },
  { title: 'Efficient workflows', body: 'Primary action in the card header; decisions are one card at the page end.' },
  { title: 'Progressive disclosure', body: 'Long content collapses; detail lives one click away in a modal or detail page.' },
  { title: 'Error prevention', body: 'Destructive / forward actions gated by a confirm dialog; submit disabled until valid.' },
  { title: 'Visible feedback', body: 'Status is a coloured and labelled badge. No silent state changes.' },
  { title: 'Reuse of existing patterns', body: 'Queue → detail, Proceed/Disapprove card, AI-review callout, Manage/View modal pair.' },
  { title: 'Accessibility as a floor', body: 'Real button semantics, visible focus, status never by colour alone. Not a formal audit.' },
  { title: 'Desktop-first, responsive-safe', body: 'Built for a desktop reviewer at maxWidth="lg"; must stay usable, not break, when narrow.' },
];

const STRUCTURAL_HEX: { hex: string; role: string }[] = [
  { hex: '#14172A', role: 'Heading text' },
  { hex: '#3B4256', role: 'Body text' },
  { hex: '#5A6273', role: 'Secondary / table-cell text' },
  { hex: '#8891A6', role: 'Muted text — subtitles, table headers' },
  { hex: '#98A1B3', role: 'Faint meta (timestamps)' },
  { hex: '#667085', role: 'Muted page-intro text' },
  { hex: '#1C2A6E', role: 'Navy — primary buttons, links' },
  { hex: '#14205A', role: 'Navy hover' },
  { hex: '#C7CEEA', role: 'Muted navy outline (outlined buttons)' },
  { hex: '#E1E4ED', role: 'Divider under a table header' },
  { hex: '#EEF0F5', role: 'Hairline borders in cards / tables' },
  { hex: '#EBEDF3', role: 'Card border (adminCardSx)' },
  { hex: '#FBFBFD', role: 'Table header background' },
  { hex: '#FAFBFD', role: 'Tinted panel / callout background' },
  { hex: '#F1F3F8', role: 'Neutral chip / inline-code background' },
];

const TYPE_ROLES: { label: string; spec: string; sx: object }[] = [
  { label: 'Page title', spec: '30 / 800 / #14172A', sx: adminTypographySx.pageTitle },
  { label: 'Showcase section heading', spec: '20 / 800 / #14172A', sx: { fontSize: 20, fontWeight: 800, color: '#14172A', letterSpacing: '-0.01em' } },
  { label: 'Page subtitle', spec: '14 / 400 / #667085', sx: adminTypographySx.pageSubtitle },
  { label: 'Card title', spec: '16 / 800 / #14172A', sx: adminTypographySx.cardTitle },
  { label: 'Card / section subtitle', spec: '13.5 / 400 / #8891A6', sx: adminTypographySx.cardSubtitle },
  { label: 'Dense form subtitle', spec: '12 / 400 / #8891A6', sx: adminTypographySx.denseSubtitle },
  { label: 'Body text', spec: '13.5 / 400 / #3B4256 / lh 1.6', sx: adminTypographySx.body },
  { label: 'Field label', spec: '12.5 / 600 / #3B4256', sx: adminTypographySx.fieldLabel },
  { label: 'Sub-section label', spec: '12 / 700 / #8891A6 / uppercase', sx: adminTypographySx.subSectionLabel },
  { label: 'Table header', spec: '11 / 700 / #8891A6 / uppercase', sx: adminTypographySx.tableHeader },
  { label: 'Badge / pill', spec: '11.5 / 700', sx: { fontSize: 11.5, fontWeight: 700, color: '#5A6273' } },
  { label: 'Meta / timestamp', spec: '11.5 / 400 / #98A1B3', sx: adminTypographySx.meta },
];

const SPACING_SCALE: { token: string; px: number }[] = [
  { token: 'spacing={1}', px: 8 },
  { token: 'spacing={1.5}', px: 12 },
  { token: 'spacing={2}  (card stack)', px: 16 },
  { token: 'spacing={2.5}', px: 20 },
  { token: 'spacing={3}', px: 24 },
  { token: 'spacing={4}', px: 32 },
];

const CONTAINER_WIDTHS: { name: string; width: string; where: string }[] = [
  { name: 'Standard review / detail page', width: 'maxWidth="lg" (1200)', where: 'almost every admin screen — nav-bar-aligned' },
  { name: 'Two-column split page', width: 'maxWidth="xl" (1536)', where: 'Initial Credit Checking split layout only' },
  { name: 'Full-bleed listing', width: 'maxWidth={false}, px {xs:2, md:5}', where: 'Application List table page' },
];

const SAMPLE_TABLE_ROWS = [
  { id: '1', institution: 'BPI Family Savings Bank', facility: 'Salary Loan', amount: '₱80,000.00', status: 'Current' },
  { id: '2', institution: 'RCBC', facility: 'Auto Loan', amount: '₱250,000.00', status: 'Current' },
  { id: '3', institution: 'China Bank Savings', facility: 'Home Loan', amount: '₱1,200,000.00', status: 'Overdue' },
];

const SOURCE_MAP: { component: string; source: string; token: string; doc: string; screens: string }[] = [
  { component: 'Admin page shell', source: 'components/admin-ui/admin-tokens.ts', token: 'adminPageSx + ADMIN_CARD_STACK_SPACING', doc: '220, 225', screens: 'every admin page' },
  { component: 'adminCardSx', source: 'components/admin-ui/admin-tokens.ts', token: '—', doc: '220, 225', screens: 'every admin card' },
  { component: 'Admin typography roles', source: 'components/admin-ui/admin-tokens.ts', token: 'adminTypographySx', doc: '220, 225', screens: 'every admin page' },
  { component: 'CollapsibleSection', source: 'components/collapsible-section/', token: 'adminCardSx', doc: '090, 100, 120, 225', screens: 'Document Checklist, FE cards, Bureau Reports' },
  { component: 'StatusBadge', source: 'components/admin-ui/status-badge.tsx', token: 'TONE_COLORS', doc: '220, 225', screens: 'Application List, every review header' },
  { component: 'ConfirmDialog', source: 'components/custom-dialog/', token: 'confirmDialogActionToneSx', doc: '100, 110, 120, 130, 160, 190, 210, 225', screens: 'every Proceed/Disapprove, every delete' },
  { component: 'ApplicationReviewHeader', source: 'sections/admin/application-review-header.tsx', token: 'STEP_TONE', doc: 'each review-page doc', screens: 'all 7 per-application pages' },
  { component: 'Admin table (recipe)', source: 'sections/admin/bureau-results-tables.tsx (BureauTable)', token: 'structural hex', doc: '070, 225', screens: 'Application List, Loan History, Bureau results' },
];

// Every G-numbered shared component (docs/225), where it lives and which screens use it —
// the audit trace. Generated from the code on 2026-11-14; update it with each new global.
const COMPONENT_REGISTRY: { g: string; name: string; purpose: string; source: string; usedIn: string }[] = [
  {
    g: "G2",
    name: "adminTableToolbarSx",
    purpose: "Search / filter bar above a table",
    source: "components/admin-ui/admin-table.tsx",
    usedIn: "application-list-view"
  },
  {
    g: "G3",
    name: "AdminTableEmptyState",
    purpose: "Empty state for a table / list (compact for sub-lists)",
    source: "components/admin-ui/admin-table.tsx",
    usedIn: "application-list-view, application-profile-view, appraisal-approver-bundle-view, credit-approval-approval-detail-view, credit-scoring-approval-detail-view, financial-report-approval-view"
  },
  {
    g: "G4",
    name: "AdminAvatar",
    purpose: "Initial avatar on a per-seed palette",
    source: "components/admin-ui/admin-table.tsx",
    usedIn: "applicant-profile-view"
  },
  {
    g: "G5",
    name: "AdminTypePill",
    purpose: "Pill for a kind (status stays StatusBadge)",
    source: "components/admin-ui/admin-table.tsx",
    usedIn: "application-list-view, fee-approvals-view, report-approvals-view"
  },
  {
    g: "G6",
    name: "AdminTableExpandableRow",
    purpose: "Table row that reveals a detail row",
    source: "components/admin-ui/admin-table.tsx",
    usedIn: "applicant-profile-view"
  },
  {
    g: "G7",
    name: "AdminDataGridStatusRow",
    purpose: "Data-grid status row",
    source: "components/admin-ui/admin-data-grid.tsx",
    usedIn: "financial-statement-modal"
  },
  {
    g: "G9",
    name: "AdminPreviewCard",
    purpose: "Preview card — text + button (secondary: a second button before it, e.g. Edit)",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "call-report-view, credit-approval-view, credit-scoring-view, initial-credit-checking-view, pn-disclosure-detail-view"
  },
  {
    g: "G10",
    name: "AdminDecisionCard",
    purpose: "Decision card at the page end (headerAction: an undo top right; a lone primary sits right of the title)",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "amortization-detail-view, appraisal-approver-bundle-view, call-report-approval-bundle-view, call-report-view, credit-approval-approval-detail-view, credit-approval-view, credit-scoring-approval-detail-view, credit-scoring-view, financial-evaluation-view, financial-report-approval-view, initial-credit-checking-view, loan-availment-detail-view, reconsideration-view, requirement-checklist-view"
  },
  {
    g: "G11",
    name: "AdminFactChipRow",
    purpose: "FactChip summary strip",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "bank-loan-report, bank-loans-modal, financial-statement-modal"
  },
  {
    g: "G12",
    name: "AdminNotice",
    purpose: "Tinted inline notice",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "application-details-card, application-profile-view, appraisal-approver-bundle-view, call-report-view, credit-approval-view, credit-scoring-view, email-templates-view, financial-evaluation-view, initial-credit-checking-view"
  },
  {
    g: "G13",
    name: "APPROVAL_STATUS_COPY",
    purpose: "Approval-stage labels",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "credit-scoring-approval-detail-view, financial-report-approval-line, financial-report-approval-view, report-approvals-view"
  },
  {
    g: "G14",
    name: "AdminApprovalHeaderCard",
    purpose: "Approval header card (optional report buttons under the chips — actions, AdminOverflowActions)",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "appraisal-approver-bundle-view, call-report-approval-bundle-view, credit-approval-approval-detail-view, credit-scoring-approval-detail-view, financial-report-approval-view, presentation-approval-detail-view, memorandum-approval-detail-view (with actions)"
  },
  {
    g: "G16",
    name: "AdminSignOff",
    purpose: "Sign-off row",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "call-report-result-modal, credit-approval-report-content, financial-statement-modal"
  },
  {
    g: "G18",
    name: "AdminSegmentedControl",
    purpose: "Segmented control",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "credit-approval-approval-detail-view"
  },
  {
    g: "G19",
    name: "AdminFormGroupLabel",
    purpose: "Form group label (optional right-side action, e.g. + Add …)",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "bank-loans-modal, amortization-detail-view"
  },
  {
    g: "G20",
    name: "AdminEntryCard",
    purpose: "Repeatable entry card (Remove is neutral) + AdminAddEntryButton",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "application-profile-view, application-validation-card, bank-loans-modal"
  },
  {
    g: "G21",
    name: "AdminNumberedSectionHeader",
    purpose: "Section header pill",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "application-profile-view, credit-approval-report-content, financial-evaluation-result-view"
  },
  {
    g: "G22",
    name: "AdminChoiceRow",
    purpose: "Choice row / tabs",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "credit-approval-fields"
  },
  {
    g: "G23",
    name: "AdminChecklist",
    purpose: "Checklist",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "credit-approval-report-content"
  },
  {
    g: "G24",
    name: "AdminFieldRow",
    purpose: "Field on one line",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "credit-approval-fields"
  },
  {
    g: "G25",
    name: "AdminSectionNav",
    purpose: "Sticky Sections nav",
    source: "components/admin-ui/admin-section-nav.tsx",
    usedIn: "application-profile-view, credit-approval-view, email-templates-view"
  },
  {
    g: "G26",
    name: "FieldColumnTable",
    purpose: "Report table with column titles (labelColumn / dashed options)",
    source: "components/admin-ui/report-field.tsx",
    usedIn: "application-profile-view, credit-approval-report-content"
  },
  {
    g: "G27",
    name: "AdminReportSignOff",
    purpose: "Report sign-off",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "appraisal-report-result-view, cash-flow-statement-card, ci-report-preview, credit-checking-result-modal, credit-scoring-report, financial-highlights-report, financial-statement-report"
  },
  {
    g: "G28",
    name: "AdminLabeledField",
    purpose: "Label-above field",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "application-profile-card, credit-approval-fields, credit-approval-report-content, final-classification-card, proposed-loan-package-card, reconsideration-view"
  },
  {
    g: "G29",
    name: "AiReviewBox",
    purpose: "AI review box + control statement",
    source: "components/admin-ui/ai-review-box.tsx",
    usedIn: "call-report-result-modal, credit-checking-result-modal, system-validation-card"
  },
  {
    g: "G30",
    name: "AdminScrollAcceptDialog",
    purpose: "Scroll-to-accept terms dialog",
    source: "components/admin-ui/admin-scroll-accept-dialog.tsx",
    usedIn: "endorsement-declaration-card"
  },
  {
    g: "G31",
    name: "AdminFormTable",
    purpose: "Form table",
    source: "components/admin-ui/admin-cards.tsx",
    usedIn: "hard-stop-screening-card, risk-overlay-card"
  },
  {
    g: "G32",
    name: "AdminFileDropzone",
    purpose: "Compact upload dropzone",
    source: "components/admin-ui/admin-file-dropzone.tsx",
    usedIn: "application-profile-view, reconsideration-view"
  },
  {
    g: "G33",
    name: "AdminDecisionHistory",
    purpose: "Decision history list",
    source: "components/admin-ui/admin-decision-history.tsx",
    usedIn: "credit-checking-result-modal"
  },
  {
    g: "G35",
    name: "AdminCellAuto",
    purpose: "Editable / auto-filled cells",
    source: "components/admin-ui/admin-cells.tsx",
    usedIn: "application-profile-view"
  },
  {
    g: "G36",
    name: "AdminSidePanel",
    purpose: "Side panel drawer",
    source: "components/admin-ui/admin-side-panel.tsx",
    usedIn: "application-profile-view"
  },
  {
    g: "G38",
    name: "AdminInlineEdit",
    purpose: "In-place edit box (saveDisabled)",
    source: "components/admin-ui/admin-edit-dialog.tsx",
    usedIn: "application-profile-view"
  },
  {
    g: "G39",
    name: "AdminDocumentThumb",
    purpose: "Uploaded image thumbnail",
    source: "components/admin-ui/admin-document-thumb.tsx",
    usedIn: "application-details-card"
  },
  {
    g: "G40",
    name: "AdminImagePreviewDialog",
    purpose: "Image preview dialog",
    source: "components/admin-ui/admin-document-thumb.tsx",
    usedIn: "application-profile-view"
  },
  {
    g: "G41",
    name: "AdminFileTypeBadge",
    purpose: "File-type badge (PDF / JPG …)",
    source: "components/admin-ui/admin-file-type-badge.tsx",
    usedIn: "application-profile-view"
  },
  {
    g: "G42",
    name: "useAdminToast",
    purpose: "Floating Saved message (toast)",
    source: "components/admin-ui/admin-toast.tsx",
    usedIn: "application-profile-view, credit-scoring-view"
  },
  {
    g: "G45",
    name: "AdminTableEditRow",
    purpose: "Edit a table row in place — a full-width row under that line (+ adminTableEditingRowSx, adminRowIconButtonSx)",
    source: "components/admin-ui/admin-table.tsx",
    usedIn: "reviews-approval-collateral"
  }
];

// Document view modal demo (2026-12-03) — a made-up borrower, nothing is saved.
const DEMO_DOC: LegalDocDraft = {
  key: 'approval-letter',
  status: 'generated',
  fields: {},
  generatedAt: null,
  signedFileName: null,
  signedFileData: null,
  signedAt: null,
  updatedAt: null,
};
const DEMO_DOC_FIELDS = approvalLetterFields({
  date: new Date(2026, 11, 4),
  accountName: 'Juan Dela Cruz',
  address: '123 Sample St., Quezon City',
  facility: 'Term Loan',
  amount: '₱1,500,000.00',
  term: '36 months',
  securities: [{ tct: 'TCT No. 000-0000', owner: 'Juan Dela Cruz', location: 'Quezon City', lotArea: '250 sq.m.' }],
  legalDocuments: ['Promissory Note', 'Real Estate Mortgage'],
});

const KNOWN_EXCEPTIONS: string[] = [
  'ConfirmDialog declares a `tone` prop that is never used — colour comes from the `confirmDialogActionToneSx` spread instead. Do not pass `tone`. (Documented, not fixed.)',
  'ApplicationDetailsCard still uses p {xs:2.5, md:3}, slightly roomier than compact adminCardSx, pending its page migration pass.',
  'Initial Credit Checking split layout uses maxWidth="xl" instead of "lg".',
  'Field / CurrencyField / ReportFileDropzone / empty-state / admin table / FactChip are inline patterns re-declared per file — pending component extraction.',
  'Primary navy button style is hand-repeated (no primaryNavyButtonSx token yet).',
  'Cash Flow Statement card is a header-only CollapsibleSection (no body, no chevron) — a supported mode.',
];

const SIMULATED: string[] = [
  'No backend / API anywhere — all data is localStorage via React Context.',
  'AI review / summary / recommendation are deterministic template strings, never a model call.',
  'Bureau result rows are canned samples seeded on file upload; the file is not parsed.',
  'Approvals stamp a fixed dummy approver name; there is no second login or role gate.',
  'File uploads are stored as data URLs; seeded records point at a bundled sample PDF.',
  '"Fill with Sample Data" page actions write deterministic sample values straight into state.',
  'Outreach ("client notified", "sent to Odoo", Request Documents) is a label only — nothing is sent.',
  'On this page: the table rows are static demo data, and the ConfirmDialog triggers change no state.',
];

// ----------------------------------------------------------------------

function SectionCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Box sx={adminCardSx}>
      <Typography sx={{ fontSize: 20, fontWeight: 800, color: '#14172A', letterSpacing: '-0.01em' }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ fontSize: 13.5, color: '#8891A6', mt: 0.5, mb: 2.5 }}>{subtitle}</Typography>
      )}
      {!subtitle && <Box sx={{ mb: 2.5 }} />}
      {children}
    </Box>
  );
}

// The audit trace under a demo: what it is, where it lives, its exact specs, where it's used.
function Spec({ rows }: { rows: [label: string, value: React.ReactNode][] }) {
  return (
    <Box sx={{ mt: 2, border: '1px dashed #E1E4ED', borderRadius: '10px', bgcolor: '#FAFBFD', px: 1.5, py: 1 }}>
      {rows.map(([label, value]) => (
        <Stack key={label} direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0, sm: 1.5 }} sx={{ py: 0.4 }}>
          <Typography sx={{ width: { sm: 110 }, flexShrink: 0, fontSize: 11.5, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#8891A6' }}>{label}</Typography>
          <Typography component="div" sx={{ fontSize: 12.5, color: '#3B4256', minWidth: 0, wordBreak: 'break-word', '& code': { fontSize: 12, bgcolor: '#EEF1FE', color: '#1C2A6E', px: 0.5, borderRadius: '4px' } }}>{value}</Typography>
        </Stack>
      ))}
    </Box>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#14172A', mb: 0.5 }}>{children}</Typography>
  );
}

function Swatch({ hex, label }: { hex: string; label: string }) {
  return (
    <Stack spacing={0.75} sx={{ minWidth: 0 }}>
      <Box sx={{ height: 44, borderRadius: '8px', bgcolor: hex, border: '1px solid rgba(20,23,42,0.08)' }} />
      <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#5A6273', fontVariantNumeric: 'tabular-nums' }}>
        {hex}
      </Typography>
      <Typography sx={{ fontSize: 11, color: '#8891A6', lineHeight: 1.4 }}>{label}</Typography>
    </Stack>
  );
}

function CalloutBox({ tone, children }: { tone: SemanticTone; children: React.ReactNode }) {
  const c = TONE_COLORS[tone];
  return (
    <Box sx={{ p: 2, borderRadius: '11px', bgcolor: c.bg, border: `1px solid ${c.border}` }}>
      <Typography
        sx={{ fontSize: 12, fontWeight: 700, color: c.text, textTransform: 'capitalize', mb: 0.5 }}
      >
        {tone}
      </Typography>
      <Typography sx={{ fontSize: 13, color: '#3B4256', lineHeight: 1.6 }}>{children}</Typography>
    </Box>
  );
}

function EmptyStateBox({ label }: { label: string }) {
  return (
    <Box sx={{ py: 3, px: 2, textAlign: 'center', borderRadius: '11px', border: '1px dashed #E1E4ED' }}>
      <Iconify icon="solar:inbox-line-bold-duotone" width={36} sx={{ color: '#C7CCDA', mb: 1 }} />
      <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>{label}</Typography>
    </Box>
  );
}

function ShowcaseNote({ children }: { children: React.ReactNode }) {
  return (
    <Typography sx={{ fontSize: 12, color: '#98A1B3', mt: 1.5, fontStyle: 'italic' }}>
      {children}
    </Typography>
  );
}

// FactChip / FactChipRow — a horizontal strip of label-over-value cells
// (uppercase gray label, bold dark value), used for a quick read-only
// summary at the top of a card or modal. Not a shared component yet —
// every screen that uses it (application-details-card.tsx,
// appraisal-report-preview.tsx, appraisal-appraiser-bundle-view.tsx,
// cash-flow-statement-card.tsx, financial-statement-report.tsx,
// payment-detail-view.tsx, and others) reimplements it locally, kept in
// sync by convention rather than a shared module. Shown here exactly as
// those screens render it, for visual reference.
function FactChip({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box
      sx={{
        flex: '1 1 128px',
        minWidth: 0,
        px: 1.75,
        py: 1,
        borderRight: { xs: 'none', sm: '1px solid #EEF0F5' },
        '&:last-of-type': { borderRight: 'none' },
      }}
    >
      <Typography
        sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#9AA2B4' }}
      >
        {label}
      </Typography>
      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', mt: 0.25 }}>
        {value}
      </Typography>
    </Box>
  );
}

function FactChipRow({ children }: { children: React.ReactNode }) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      sx={{ borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD', overflow: 'hidden' }}
    >
      {children}
    </Stack>
  );
}

export function DesignSystemView() {
  const [cardExpanded, setCardExpanded] = useState(true);
  const [aiExpanded, setAiExpanded] = useState(true);
  const [confirmTone, setConfirmTone] = useState<'default' | 'destructive' | 'delete' | null>(null);
  const [demoDocOpen, setDemoDocOpen] = useState(false);
  const [demoReportOpen, setDemoReportOpen] = useState(false);
  const { showToast, toastElement } = useAdminToast();
  const [demoFiles, setDemoFiles] = useState<File[]>([]);
  const [demoInline, setDemoInline] = useState<{ name: string; remarks: string } | null>(null);
  const [demoComaker, setDemoComaker] = useState<Comaker | null>(null);
  const [demoRows, setDemoRows] = useState([
    { id: 'a', refNo: 'TCT-2024-00981', type: 'Real Estate', value: '2500000' },
    { id: 'b', refNo: 'PLT-NBC-4412', type: 'Vehicle', value: '850000' },
  ]);
  const [demoRowEdit, setDemoRowEdit] = useState<{ id: string; refNo: string; value: string } | null>(null);
  const [demoEntries, setDemoEntries] = useState(['Entry A']);
  const [demoText, setDemoText] = useState('');
  const [demoAmount, setDemoAmount] = useState('');

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      {/* Overview -------------------------------------------------- */}
      <Stack spacing={1} sx={{ mb: 4 }}>
        <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
          Design System — Admin Portal
        </Typography>
        <Typography sx={{ fontSize: 14, color: '#667085', lineHeight: 1.6 }}>
          Every primitive below is rendered from the real shared tokens in{' '}
          <Box component="code" sx={{ fontSize: 12.5, bgcolor: '#F1F3F8', px: 0.75, py: 0.25, borderRadius: '6px' }}>
            src/components/admin-ui
          </Box>{' '}
          and{' '}
          <Box component="code" sx={{ fontSize: 12.5, bgcolor: '#F1F3F8', px: 0.75, py: 0.25, borderRadius: '6px' }}>
            src/components/collapsible-section
          </Box>
          . The canonical rules — including everything not shown visually — live in{' '}
          <Box component="code" sx={{ fontSize: 12.5, bgcolor: '#F1F3F8', px: 0.75, py: 0.25, borderRadius: '6px' }}>
            {DOC_PATH}
          </Box>
          . Covers <strong>admin screens only</strong>; borrower / auth screens have their own
          conventions.
        </Typography>
      </Stack>

      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {/* Design principles ------------------------------------- */}
        <SectionCard title="Design principles" subtitle="docs/225 §3.">
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
              gap: 2,
            }}
          >
            {PRINCIPLES.map((p) => (
              <Box key={p.title} sx={{ p: 1.75, borderRadius: '11px', bgcolor: '#FAFBFD', border: '1px solid #EEF0F5' }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', mb: 0.5 }}>
                  {p.title}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: '#5A6273', lineHeight: 1.55 }}>{p.body}</Typography>
              </Box>
            ))}
          </Box>
        </SectionCard>

        {/* Colour tokens --------------------------------------------- */}
        <SectionCard
          title="Colour tokens"
          subtitle="TONE_COLORS — one entry per semantic tone. Never hand-type a semantic hex."
        >
          <Stack spacing={2.5}>
            {SEMANTIC_TONES.map((tone) => {
              const c = TONE_COLORS[tone];
              return (
                <Box key={tone}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#14172A', mb: 1, textTransform: 'capitalize' }}>
                    {tone}
                  </Typography>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(5, 1fr)' },
                      gap: 1.5,
                    }}
                  >
                    <Swatch hex={c.bg} label="bg" />
                    <Swatch hex={c.text} label="text" />
                    <Swatch hex={c.border} label="border" />
                    <Swatch hex={c.solid} label="solid" />
                    <Swatch hex={c.solidHover} label="solidHover" />
                  </Box>
                </Box>
              );
            })}
          </Stack>

          <Box sx={{ mt: 3, pt: 3, borderTop: '1px solid #EEF0F5' }}>
            <SubHeading>STEP_TONE — pipeline-step pills</SubHeading>
            <Typography sx={{ fontSize: 13, color: '#8891A6', mb: 1.5 }}>
              Shared by the Application List Status column (with the <code>dot</code> variant) and
              ApplicationReviewHeader. Keyed by step, not decision.
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {(Object.keys(STEP_TONE) as (keyof typeof STEP_TONE)[]).map((step) => (
                <StatusBadge key={step} tone={STEP_TONE[step]} label={step} dot />
              ))}
            </Stack>
          </Box>

          <Box sx={{ mt: 3, pt: 3, borderTop: '1px solid #EEF0F5' }}>
            <SubHeading>Shared structural hex (not tokenised — reuse verbatim)</SubHeading>
            <Box
              sx={{
                mt: 1.5,
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)', md: 'repeat(5, 1fr)' },
                gap: 1.5,
              }}
            >
              {STRUCTURAL_HEX.map((h) => (
                <Swatch key={h.hex} hex={h.hex} label={h.role} />
              ))}
            </Box>
          </Box>
        </SectionCard>

        {/* Typography ------------------------------------------------- */}
        <SectionCard
          title="Typography"
          subtitle="Plus Jakarta Sans. Match the role — don't invent a size."
        >
          <Stack divider={<Box sx={{ borderTop: '1px solid #EEF0F5' }} />}>
            {TYPE_ROLES.map((role) => (
              <Stack
                key={role.label}
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ sm: 'baseline' }}
                spacing={{ xs: 0.5, sm: 3 }}
                sx={{ py: 1.75 }}
              >
                <Typography sx={{ ...role.sx, flex: 1, minWidth: 0 }}>
                  {role.label} — the quick brown fox
                </Typography>
                <Typography sx={{ fontSize: 12, color: '#8891A6', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                  {role.spec}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </SectionCard>

        {/* Spacing & layout ---------------------------------------- */}
        <SectionCard title="Spacing & layout" subtitle="MUI spacing unit = 8px. docs/225 §4.5 – §5.">
          <SubHeading>Spacing scale</SubHeading>
          <Stack spacing={1} sx={{ mt: 1, mb: 3 }}>
            {SPACING_SCALE.map((s) => (
              <Stack key={s.token} direction="row" alignItems="center" spacing={2}>
                <Box sx={{ height: 12, width: s.px, bgcolor: '#1C2A6E', borderRadius: '3px', flexShrink: 0 }} />
                <Typography sx={{ fontSize: 12.5, color: '#5A6273', fontVariantNumeric: 'tabular-nums' }}>
                  {s.token} — {s.px}px
                </Typography>
              </Stack>
            ))}
          </Stack>

          <SubHeading>Container widths</SubHeading>
          <Box sx={{ mt: 1, mb: 3, border: '1px solid #EBEDF3', borderRadius: '12px', overflow: 'hidden' }}>
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow
                    sx={adminTableHeadRowSx}
                  >
                    <TableCell>Container</TableCell>
                    <TableCell>Width</TableCell>
                    <TableCell>Where</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {CONTAINER_WIDTHS.map((c) => (
                    <TableRow
                      key={c.name}
                      sx={{ '&:last-of-type td': { borderBottom: 0 }, '& td': { borderColor: '#EEF0F5', fontSize: 13, color: '#5A6273', py: 1.375, px: 2 } }}
                    >
                      <TableCell sx={{ fontWeight: 600, color: '#14172A' }}>{c.name}</TableCell>
                      <TableCell>{c.width}</TableCell>
                      <TableCell>{c.where}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          <SubHeading>Responsive stacking</SubHeading>
          <Typography sx={{ fontSize: 12.5, color: '#8891A6', mb: 1 }}>
            Horizontal on desktop, vertical when narrow — <code>direction={'{{ xs: \'column\', sm: \'row\' }}'}</code>.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            {['Block A', 'Block B', 'Block C'].map((b) => (
              <Box key={b} sx={{ flex: 1, p: 1.5, borderRadius: '10px', bgcolor: '#FAFBFD', border: '1px solid #EEF0F5', textAlign: 'center', fontSize: 12.5, color: '#5A6273' }}>
                {b}
              </Box>
            ))}
          </Stack>
        </SectionCard>

        {/* Buttons & states ------------------------------------------ */}
        <SectionCard
          title="Buttons & states"
          subtitle="Primary = contained navy. Secondary/View/Manage = outlinedNavyButtonSx. More-actions = iconButtonBorderedSx."
        >
          <Stack direction="row" flexWrap="wrap" gap={1.5} alignItems="center">
            <Button
              variant="contained"
              startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
              sx={{ bgcolor: '#1C2A6E', borderRadius: '10px', px: 2.5, '&:hover': { bgcolor: '#14205A' } }}
            >
              Primary action
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />}
              sx={{ ...outlinedNavyButtonSx, px: 1.5 }}
            >
              View
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Iconify icon="solar:pen-bold-duotone" width={15} />}
              sx={{ ...outlinedNavyButtonSx, px: 1.5 }}
            >
              Manage
            </Button>
            <Button
              variant="outlined"
              sx={{ color: '#5A6273', borderColor: '#C7CCDA', borderRadius: '10px', px: 2.5, '&:hover': { color: '#B32C22', borderColor: '#B32C22', bgcolor: '#FDF3F2' } }}
            >
              Disapprove
            </Button>
            <IconButton size="small" sx={iconButtonBorderedSx}>
              <Iconify icon="eva:more-vertical-fill" width={18} />
            </IconButton>
            <Button variant="contained" disabled sx={{ borderRadius: '10px', px: 2.5 }}>
              Disabled
            </Button>
          </Stack>
          <ShowcaseNote>
            No loading/spinner button state — admin actions write synchronous localStorage. `disabled`
            is used to gate a submit until its inputs are valid.
          </ShowcaseNote>
        </SectionCard>

        {/* Form controls & validation ------------------------------- */}
        <SectionCard
          title="Form controls & validation"
          subtitle="Label above the field (12.5/600). Required = red *. Currency via NumericFormat."
        >
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 2 }}>
            <Stack spacing={0.75}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256' }}>
                Text field
                <Box component="span" sx={{ color: '#F04438' }}> *</Box>
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="Type here"
                value={demoText}
                onChange={(e) => setDemoText(e.target.value)}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } }}
              />
            </Stack>

            <Stack spacing={0.75}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256' }}>
                Currency field
              </Typography>
              <NumericFormat
                fullWidth
                size="small"
                customInput={TextField}
                placeholder="0.00"
                value={demoAmount}
                onValueChange={({ value }) => setDemoAmount(value)}
                thousandSeparator=","
                decimalScale={2}
                allowNegative={false}
                valueIsNumericString
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Typography sx={{ fontSize: 14, fontWeight: 700, color: TONE_COLORS.info.solid }}>₱</Typography>
                    </InputAdornment>
                  ),
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } }}
              />
            </Stack>

            <Stack spacing={0.75}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256' }}>Date field</Typography>
              <TextField
                fullWidth
                size="small"
                type="date"
                InputLabelProps={{ shrink: true }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } }}
              />
            </Stack>

            <Stack spacing={0.75}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256' }}>Disabled field</Typography>
              <TextField
                fullWidth
                size="small"
                disabled
                value="Read-only value"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
              />
            </Stack>
          </Box>
          <ShowcaseNote>
            Inline pattern, pending component extraction — screens re-declare a local `Field` /
            `CurrencyField` helper. No live inline error text: the submit button stays disabled until
            valid. Fields persist to localStorage on keystroke; a &ldquo;Save&rdquo; button only
            stamps a timestamp. The shared ₱ input is <code>AdminCurrencyField</code>; inside
            <code>AdminLabeledField</code> it carries its name on the border like a TextField
            (2026-12-11, first used by Loan Availment&rsquo;s Processing Slip).
          </ShowcaseNote>
        </SectionCard>

        {/* Cards & containers -------------------------------------- */}
        <SectionCard
          title="Cards & containers — the CollapsibleSection header contract"
          subtitle="title = card name. subtitle = one-line description, under the title. headerAction = primary button(s), trailing edge."
        >
          <Stack spacing={2}>
            <Box sx={adminCardSx}>
              <CollapsibleSection
                title="Example Card"
                titleFontWeight={800}
                subtitleSx={{ fontSize: 12, mt: 0 }}
                bodySx={{ pt: 2 }}
                subtitle="This description sits under the title — part of the header, visible even when collapsed."
                expanded={cardExpanded}
                onToggle={() => setCardExpanded((prev) => !prev)}
                badge={<CollapsibleSectionBadge received={3} total={9} />}
                headerAction={
                  <Stack direction="row" spacing={1}>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<Iconify icon="solar:pen-bold-duotone" width={15} />}
                      sx={{ ...outlinedNavyButtonSx, px: 1.5 }}
                    >
                      Manage
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />}
                      sx={{ ...outlinedNavyButtonSx, px: 1.5 }}
                    >
                      View
                    </Button>
                  </Stack>
                }
              >
                <Box
                  sx={{
                    p: 2,
                    borderRadius: '11px',
                    bgcolor: '#F9FAFC',
                    border: '1px solid #EEF0F5',
                  }}
                >
                  <Typography sx={{ fontSize: 13, color: '#8891A6' }}>
                    Body content — rows, a table, a form. The description is already in the header,
                    so the body starts straight into content.
                  </Typography>
                </Box>
              </CollapsibleSection>
            </Box>

            <CalloutBox tone="error">
              <strong>Don&apos;t:</strong> repeat the card title in a nested white box · put Manage/View
              in the body · put the description as the body&apos;s first line instead of the{' '}
              <code>subtitle</code> prop · add zebra striping to a table · hand-type{' '}
              <code>#8891A6</code>.
            </CalloutBox>
          </Stack>
        </SectionCard>

        {/* AI review card --------------------------------------------- */}
        <SectionCard
          title="AI Review card"
          subtitle="The one AiReviewCard — a CollapsibleSection with a magic-stick icon, a risk box, and the AI Control Statement footnote. Compact or rich, by the slots the screen passes."
        >
          <SubHeading>Compact — Requirement Checklist / Credit Investigation / Financial Evaluation</SubHeading>
          <Typography sx={{ fontSize: 12.5, color: '#8891A6', mb: 1.5 }}>
            Pass <code>risk</code> + <code>summary</code> + <code>recommendation</code>. The risk level
            shows as a pill, not in the heading.
          </Typography>
          <AiReviewCard
            expanded={aiExpanded}
            onToggle={() => setAiExpanded((v) => !v)}
            subtitle="Automatically checks each uploaded document for completeness against the checklist above."
            risk={AI_REVIEW_RISK_STYLES.watch}
            summary="7 of 10 documents are on file. AI verified 6 document(s), flagged 1 for review, and found 3 still missing."
            recommendation="3 outstanding item(s) — Proof of Billing, Working Visa, Statement of Account — are incomplete. Return to Requirement Checklist to resolve them before proceeding."
          />

          <Box sx={{ mt: 3 }}>
            <SubHeading>Rich — Initial Credit Checking</SubHeading>
            <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>
              Pass <code>richResult</code> (an <code>InitialCreditCheckingResult</code>). Renders{' '}
              <code>AiRecommendationSummary</code>: Overall Assessment, AI Summary sub-groups,
              Recommended Action, Review Basis, Required Verification, and its own Control Statement.
              Optionally pass a <code>footer</code> (Initial Credit Checking&apos;s &ldquo;View
              Result&rdquo; row). Shown on that screen, not duplicated here.
            </Typography>
          </Box>
        </SectionCard>

        {/* Tables & lists ---------------------------------------- */}
        <SectionCard
          title="Tables & lists"
          subtitle="#FBFBFD uppercase gray head, #EEF0F5 borders, plain white rows (no zebra), tabular-nums amounts."
        >
          <Box sx={{ border: '1px solid #EBEDF3', borderRadius: '16px', overflow: 'hidden' }}>
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow
                    sx={adminTableHeadRowSx}
                  >
                    <TableCell>Institution</TableCell>
                    <TableCell>Facility</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {SAMPLE_TABLE_ROWS.map((row) => (
                    <TableRow
                      key={row.id}
                      sx={{
                        '&:last-of-type td': { borderBottom: 0 },
                        '& td': { borderColor: '#EEF0F5', fontSize: 13, color: '#5A6273', py: 1.375, px: 2 },
                      }}
                    >
                      <TableCell sx={{ fontWeight: 600, color: '#14172A' }}>{row.institution}</TableCell>
                      <TableCell>{row.facility}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#14172A', fontVariantNumeric: 'tabular-nums' }}>
                        {row.amount}
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone={row.status === 'Overdue' ? 'error' : 'success'} label={row.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
          <ShowcaseNote>
            Demo data. Recipe only — closest shared impl is `BureauTable` (bureau-results-tables.tsx),
            still local. Pending component extraction.
          </ShowcaseNote>
        </SectionCard>

        {/* FactChip --------------------------------------------------- */}
        <SectionCard
          title="FactChip — quick-read summary strip"
          subtitle="Label-over-value cells in a horizontal strip. Used for a card/modal's at-a-glance summary."
        >
          <FactChipRow>
            <FactChip label="Loan Type" value="Personal Loan" />
            <FactChip label="Amount" value="₱150,000" />
            <FactChip label="Term" value="24 months" />
            <FactChip label="Purpose" value="Home Improvement" />
            <FactChip label="Gross Monthly Income" value="₱45,000" />
            <FactChip label="Date Filed" value="8/29/2026" />
          </FactChipRow>
          <ShowcaseNote>
            Demo data. Not a shared component — reimplemented locally per screen (see the code comment
            above `FactChip` in this file for every current usage site). Pending extraction into a
            shared module.
          </ShowcaseNote>
        </SectionCard>

        {/* Badges & status ------------------------------------------- */}
        <SectionCard
          title="Badges & status indicators"
          subtitle="StatusBadge — the one pill for every status / count chip. Status always reads as text, not colour alone."
        >
          <Stack spacing={2}>
            <Stack direction="row" flexWrap="wrap" gap={1.25}>
              {SEMANTIC_TONES.map((tone) => (
                <StatusBadge key={tone} tone={tone} label={tone} />
              ))}
            </Stack>
            <Stack direction="row" flexWrap="wrap" gap={1.25}>
              <StatusBadge tone="success" label="Verified" icon="solar:check-circle-bold-duotone" />
              <StatusBadge tone="warning" label="Needs review" icon="solar:info-circle-bold-duotone" />
              <StatusBadge tone="error" label="Missing" icon="solar:close-circle-bold-duotone" />
              <CollapsibleSectionBadge received={3} total={9} />
            </Stack>
          </Stack>
        </SectionCard>

        {/* Alerts / feedback ------------------------------------- */}
        <SectionCard
          title="Alerts & feedback"
          subtitle="Tinted callout boxes for AI/summary/warnings; the floating Saved toast after a save / add / delete (G42). No spinners."
        >
          <Stack spacing={1.5}>
            {SEMANTIC_TONES.map((tone) => (
              <CalloutBox key={tone} tone={tone}>
                A {tone} message uses TONE_COLORS.{tone} — bg, text, border.
              </CalloutBox>
            ))}
            <EmptyStateBox label="No files uploaded yet." />
            <SubHeading>Toast — the floating Saved message</SubHeading>
            <Stack direction="row" flexWrap="wrap" gap={1.5}>
              <Button variant="contained" onClick={() => showToast('Loans saved')} sx={{ bgcolor: '#1C2A6E', borderRadius: '10px', px: 2.5, '&:hover': { bgcolor: '#14205A' } }}>
                Show “Loans saved”
              </Button>
              <Button variant="outlined" onClick={() => showToast('Document deleted', 'deleted')} sx={outlinedNavyButtonSx}>
                Show “Document deleted”
              </Button>
            </Stack>
            <Spec
              rows={[
                ['Component', <span key="value"><code>useAdminToast()</code> → <code>{'{ showToast(message, tone?), toastElement }'}</code> · G42</span>],
                ['Source', <code key="value">components/admin-ui/admin-toast.tsx</code>],
                ['Specs', 'MUI Snackbar, bottom-centre, auto-hide 2500ms · navy #1C2A6E pill, radius 10px, px 16 / py 9, shadow 0 8 24 rgba(20,23,42,.18) · 13/600 white text · icon 18px: check #6CE9A6 (success) / trash #C9D1F5 (deleted — never red) · a new message replaces the last'],
                ['Copy', 'Short, past tense: “{Group} saved”, “Document added”, “Document deleted”, “Promissory note added”'],
                ['Used in', 'application-profile-view (every group / list save, Add / Delete), credit-scoring-view (Save All)'],
              ]}
            />
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminTableEmptyState</code> (<code>compact</code> for a sub-list) · G3</span>],
                ['Source', <code key="value">components/admin-ui/admin-table.tsx</code>],
                ['Specs', 'adminCardSx box · compact: p 20px, icon 32px #C7CCDA, title 14/700 #14172A, note 13px #8891A6, optional action (AdminAddEntryButton) · full: icon 48px, cardTitle, note 14px'],
                ['Rule', 'Every empty table / list / block uses it (never plain grey text); an empty list shows only its Add — no Edit'],
              ]}
            />
          </Stack>
        </SectionCard>

        {/* Dialogs & modals ------------------------------------- */}
        <SectionCard
          title="Dialogs & modals"
          subtitle="ConfirmDialog — tone via confirmDialogActionToneSx: default (navy) for approve / proceed and delete / remove; destructive (red) for disapprove / reject / decline only. Delete is never red."
        >
          <Stack direction="row" flexWrap="wrap" gap={1.5}>
            <Button
              variant="contained"
              onClick={() => setConfirmTone('default')}
              sx={{ bgcolor: '#1C2A6E', borderRadius: '10px', px: 2.5, '&:hover': { bgcolor: '#14205A' } }}
            >
              Open default confirm
            </Button>
            <Button
              variant="outlined"
              onClick={() => setConfirmTone('destructive')}
              sx={{ color: '#5A6273', borderColor: '#C7CCDA', borderRadius: '10px', px: 2.5, '&:hover': { color: '#B32C22', borderColor: '#B32C22' } }}
            >
              Open destructive confirm
            </Button>
            <Button variant="outlined" onClick={() => setConfirmTone('delete')} sx={outlinedNavyButtonSx}>
              Open delete confirm
            </Button>
          </Stack>
          <Spec
            rows={[
              ['Component', <span key="value"><code>ConfirmDialog</code> + <code>confirmDialogActionToneSx</code></span>],
              ['Source', <code key="value">components/custom-dialog/confirm-dialog.tsx</code>],
              ['Tones', 'default = navy (approve / proceed / delete / remove) · destructive = red (disapprove / reject / decline only)'],
              ['Rule', 'Delete is never red (2026-11-14) — confirm, trash icons, Remove buttons and the deleted toast stay neutral #5A6273 / navy'],
              ['Used in', 'every Proceed / Disapprove / Decline; delete confirms in application-profile-view, bank-statement-card, additional-financial-files-card'],
            ]}
          />
          <ShowcaseNote>
            These triggers change no application state. `ConfirmDialog` also declares an unused `tone`
            prop — see Known exceptions.
          </ShowcaseNote>

          <Box sx={{ mt: 3 }}>
            <SubHeading>Document view modal</SubHeading>
            <Button variant="outlined" onClick={() => setDemoDocOpen(true)} startIcon={<Iconify icon="solar:eye-bold-duotone" width={18} />} sx={outlinedNavyButtonSx}>
              Open document view
            </Button>
            <Spec
              rows={[
                ['Component', <code key="value">LegalPreviewDialog({'{ doc, fields, onClose }'})</code>],
                ['Source', <code key="value">sections/admin/legal/legal-preview-dialog.tsx</code>],
                ['Specs', 'Dialog md · header: title 16/700 #14172A + one-line subtitle 13 #8891A6 on the left; on the right small outlined navy PDF · DOCX (download icon 18px, px 1.5) then the close X · body #F5F6FA with the white page (max 720, 6px radius, soft shadow, Times New Roman 15 / 1.7) · a Signed document carries a rotated green “Signed · date” stamp'],
                ['Rule', 'No footer and no second Close button — the X closes it; the document actions sit in the header beside the X (2026-12-03)'],
                ['Used in', 'Legal Documents table — every View (Reviews and Approval has its own Approval Letter view, 2026-12-04)'],
              ]}
            />
          </Box>
          <LegalPreviewDialog doc={demoDocOpen ? DEMO_DOC : null} fields={DEMO_DOC_FIELDS} onClose={() => setDemoDocOpen(false)} />

          <Box sx={{ mt: 3 }}>
            <SubHeading>Report preview dialog</SubHeading>
            <Button variant="outlined" onClick={() => setDemoReportOpen(true)} startIcon={<Iconify icon="solar:eye-bold-duotone" width={18} />} sx={outlinedNavyButtonSx}>
              Open report preview
            </Button>
            <Spec
              rows={[
                ['Component', <code key="value">ReportPreviewDialog({'{ open, onClose, title, submittedAt?, meta?, actions?, maxWidth? }'})</code>],
                ['Source', <code key="value">sections/admin/report-preview-dialog.tsx</code>],
                ['Specs', 'Dialog lg, transparent paper · the report page\'s blue header (ResultPageHeader, no Back): "Preview only" in place of "Generated …" until submitted, then "Submitted {date}" · Close (white outline) at its right, optional extra buttons before it (reportHeaderButtonSx) · the report in the white card under it'],
                ['Rule', 'Preview only — no download / print in a report preview (2026-12-29)'],
                ['Used in', 'Call Report, Initial Credit Checking, CI Report, Credit Scoring, Credit Approval, Processing Slip, Amortization Schedule, Promissory Note, Disclosure Statement, Request for Loan Release'],
              ]}
            />
          </Box>
          <ReportPreviewDialog
            open={demoReportOpen}
            onClose={() => setDemoReportOpen(false)}
            title="Sample Report"
            applicant={{ name: 'Juan Dela Cruz', email: 'juan.delacruz@example.com' }}
          >
            <FieldTable>
              <FieldTableRow pairs={[['Borrower', 'Juan Dela Cruz'], ['Principal', '₱150,000.00']]} />
              <FieldTableRow pairs={[['Term', '24 months'], ['Net Proceeds', '₱114,529.50']]} />
            </FieldTable>
          </ReportPreviewDialog>
        </SectionCard>

        {/* Report & list tables (G26) ---------------------------- */}
        <SectionCard
          title="Report & list tables"
          subtitle="FieldTable for label → value details; FieldColumnTable for columns. A list (no row labels) uses labelColumn={false} and dashed row lines."
        >
          <Stack spacing={2}>
            <SubHeading>FieldTable / FieldTableRow — label → value</SubHeading>
            <FieldTable>
              <FieldTableRow labelWidth={{ sm: 172 }} pairs={[['Branch', 'Makati Branch'], ['Industry Type', 'Employed / Salaried']]} />
              <FieldTableRow labelWidth={{ sm: 172 }} pairs={[['Address', '6750 Ayala Avenue, Barangay San Lorenzo, Makati, Metro Manila, 1200']]} />
            </FieldTable>
            <Spec
              rows={[
                ['Component', <span key="value"><code>FieldTable</code> + <code>FieldTableRow({'{ pairs, labelWidth? }'})</code></span>],
                ['Source', <code key="value">components/admin-ui/report-field.tsx</code>],
                ['Specs', 'frame 1px #EEF0F5, radius 12px · label cell #F5F6FA, 13px #8891A6, width = longest label (labelWidth) · value 13.5/700 #14172A · solid #EEF0F5 row lines · stacks on xs'],
                ['Used in', 'application-profile-view (Personal / Work / Loan Information), credit-checking-result-modal, report pages'],
              ]}
            />
            <SubHeading>FieldColumnTable — a list (labelColumn={'{false}'}, dashed)</SubHeading>
            <FieldColumnTable
              labelColumn={false}
              dashed
              columns={['Institution', 'Facility', 'Approved Amount', 'Maturity']}
              template="minmax(0, 1fr) minmax(0, 1fr) minmax(148px, 1fr) minmax(112px, 1fr)"
              rows={[
                ['BDO Unibank', 'Auto Loan', '₱200,000', '06/15/2027'],
                ['BPI', 'Salary Loan', '₱80,000', '01/30/2026'],
              ]}
            />
            <SubHeading>FieldColumnTable — default (row-label first column)</SubHeading>
            <FieldColumnTable
              columns={['Indicator', 'Result', 'Policy']}
              rows={[
                ['DSR', '32%', '≤ 40%'],
                ['Years employed', '5 years', '≥ 2 years'],
              ]}
            />
            <Spec
              rows={[
                ['Component', <span key="value"><code>FieldColumnTable({'{ columns, rows, template?, hideHeader?, labelColumn?, dashed? }'})</code> · G26</span>],
                ['Source', <code key="value">components/admin-ui/report-field.tsx</code>],
                ['Specs', 'header #F5F6FA, 12.5/700 #8891A6 (hidden on xs) · cells 13/700 #14172A · labelColumn (default true): first cell #FAFBFD 13/600 #3B4256 · dashed: row lines 1px dashed #EEF0F5 (else solid) · a column width is a minimum: minmax(width, 1fr), spare room shared'],
                ['Dates', 'Shown MM/DD/YYYY (formatProfileDate); stored yyyy-mm-dd'],
                ['Used in', 'credit-approval-report-content (default), application-profile-view (labelColumn={false} dashed — every list)'],
              ]}
            />
          </Stack>
        </SectionCard>

        {/* Uploads & files (G32, G41) ---------------------------- */}
        <SectionCard
          title="Uploads & files"
          subtitle="One dropzone, one file badge, one file-list row. View / Download / Delete are neutral icons; Delete only for what was added on the page."
        >
          <Stack spacing={2}>
            <SubHeading>AdminFileTypeBadge</SubHeading>
            <Stack direction="row" spacing={1.5} alignItems="center">
              {['note.pdf', 'id-front.jpg', 'scan.png', 'notes.docx', 'file'].map((name) => (
                <Stack key={name} direction="row" spacing={0.75} alignItems="center">
                  <AdminFileTypeBadge fileName={name} />
                  <Typography sx={{ fontSize: 12.5, color: '#5A6273' }}>{name}</Typography>
                </Stack>
              ))}
            </Stack>
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminFileTypeBadge({'{ fileName, href? }'})</code> + <code>adminFileType()</code> · G41</span>],
                ['Source', <code key="value">components/admin-ui/admin-file-type-badge.tsx</code>],
                ['Specs', '18×22px page, radius 3/6/3/3, folded corner 6px #D5DCF7 · fill #EEF1FE, border 1px #D5DCF7 · type 6/800 #1C2A6E (extension, else a data URL’s type; FILE when unknown)'],
                ['Used in', 'AdminFileDropzone (picked files), application-profile-view (Documents, Promissory Notes)'],
              ]}
            />
            <SubHeading>AdminFileDropzone</SubHeading>
            <Box sx={{ maxWidth: 520 }}>
              <AdminFileDropzone single files={demoFiles} onChange={setDemoFiles} label="Choose a file — image or PDF" />
            </Box>
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminFileDropzone({'{ files, onChange, label?, single?, imagesOnly?, accept? }'})</code> · G32</span>],
                ['accept', 'optional react-dropzone accept map (2026-12-04) — other file types, e.g. .docx; wins over imagesOnly'],
                ['Source', <code key="value">components/admin-ui/admin-file-dropzone.tsx</code>],
                ['Specs', 'picked file row: #F9FAFC, 1px #EEF0F5, radius 10px, file badge + name (fieldLabel, #344054) + ✕ · drop row: 1.5px dashed #B0B8CC, #EEF1FE, radius 10px, min-height 44, upload icon + navy label; hover border #1C2A6E'],
                ['Stored as', 'data URL (fileToDataUrl) — no real upload in the prototype'],
                ['Used in', 'reconsideration-view, application-profile-view (ID images, Add Document, Add Promissory Note), legal-template-dialog (.docx template, Legal Document Management)'],
              ]}
            />
            <SubHeading>File-list row (Documents / Promissory Notes)</SubHeading>
            <Box sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: 'common.white', overflow: 'hidden' }}>
              {[
                { name: 'Certificate of Employment', file: 'coe.pdf', meta: 'coe.pdf · 11/14/2026 · Ramon Cruz', remark: 'Issued by Accenture HR, Oct 2026.', added: true },
                { name: 'CIC Check', file: 'sample-local-pdf.pdf', meta: 'sample-local-pdf.pdf · 11/12/2026 · Ramon Cruz', remark: '', added: false },
              ].map((row) => (
                <Stack key={row.name} direction="row" spacing={1.5} alignItems="center" sx={{ px: 1.5, py: 1.1, '&:not(:last-of-type)': { borderBottom: '1px dashed #EEF0F5' } }}>
                  <AdminFileTypeBadge fileName={row.file} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{row.name}</Typography>
                    <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>{row.meta}</Typography>
                    {row.remark && <Typography sx={{ fontSize: 12.5, color: '#3B4256', fontStyle: 'italic', mt: 0.25 }}>“{row.remark}”</Typography>}
                  </Box>
                  <Stack direction="row" spacing={0.25}>
                    <Tooltip title="View"><IconButton size="small"><Iconify icon="solar:eye-bold-duotone" width={18} /></IconButton></Tooltip>
                    <Tooltip title="Download"><IconButton size="small"><Iconify icon="solar:download-minimalistic-bold-duotone" width={18} /></IconButton></Tooltip>
                    <Tooltip title={row.added ? 'Delete' : 'Kept by its step — delete it there'}>
                      <span>
                        <IconButton size="small" disabled={!row.added}><Iconify icon="solar:trash-bin-trash-bold-duotone" width={18} /></IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                </Stack>
              ))}
            </Box>
            <Spec
              rows={[
                ['Pattern', 'File-list row (inline in application-profile-view: documentTable) — pending extraction'],
                ['Specs', 'row px 12 / py 9, dashed 1px #EEF0F5 between rows, hover #FAFBFD · badge (G41) · name 13/700 #14172A · meta 12.5 #8891A6 “file · MM/DD/YYYY · uploader” · remark 12.5 italic #3B4256 · actions: small IconButtons 18px, default grey — View (image → AdminImagePreviewDialog G40, PDF → new tab), Download (downloadAdminFile), Delete (only added items; ConfirmDialog default tone)'],
                ['Used in', 'application-profile-view — Documents (grouped by step in CollapsibleSection cards, search), Promissory Notes'],
              ]}
            />
          </Stack>
        </SectionCard>

        {/* In-place editing & fields (G20, G38) ------------------ */}
        <SectionCard
          title="In-place editing & fields"
          subtitle="Outlined fields (adminFieldSx) in a 12-track grid, three per row with no gaps; Save disabled until the required inputs are in; a type-ahead where the app already knows the values."
        >
          <Stack spacing={2}>
            {demoInline ? (
              <AdminInlineEdit
                saveLabel="Save Document"
                saveDisabled={!demoInline.name.trim()}
                onCancel={() => setDemoInline(null)}
                onSave={() => {
                  setDemoInline(null);
                  showToast('Document added');
                }}
              >
                <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
                  <Autocomplete
                    freeSolo
                    size="small"
                    options={['Certificate of Employment', 'Income Tax Return', 'Proof of Billing', 'Statement of Account']}
                    inputValue={demoInline.name}
                    onInputChange={(_, value) => setDemoInline((current) => current && { ...current, name: value })}
                    renderInput={(params) => <TextField {...params} label="Document Name" placeholder="Type to search" InputLabelProps={{ ...params.InputLabelProps, shrink: true }} sx={adminFieldSx} />}
                  />
                  <TextField size="small" label="Remarks" placeholder="Optional" value={demoInline.remarks} onChange={(event) => setDemoInline((current) => current && { ...current, remarks: event.target.value })} InputLabelProps={{ shrink: true }} sx={adminFieldSx} />
                </Box>
              </AdminInlineEdit>
            ) : (
              <Box>
                <Button variant="outlined" onClick={() => setDemoInline({ name: '', remarks: '' })} sx={outlinedNavyButtonSx}>
                  Open an in-place edit
                </Button>
              </Box>
            )}
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminInlineEdit({'{ saveLabel, onCancel, onSave, saveDisabled?, children }'})</code> · G38</span>],
                ['Source', <code key="value">components/admin-ui/admin-edit-dialog.tsx</code>],
                ['Specs', 'box #FAFBFD, 1px #EEF0F5, radius 12px, p 12 (top 20) · Cancel small grey #5A6273 · Save small navy #1C2A6E, radius 10px, disabled until valid (saveDisabled)'],
                ['Fields', <span key="value"><code>adminFieldSx</code>: outlined label on the border (notch = 12px label), radius 10px, 13px text, white · 12-track grid: a field spans 3 / 4 (default) / 6 / 12 · three per row, a leftover spans the row · the same type and pick list as the field on other pages</span>],
                ['Type-ahead', <span key="value"><code>Autocomplete freeSolo</code> + <code>adminFieldSx</code>: suggests known values, accepts a new one</span>],
                ['Used in', 'application-profile-view (every group, Add Document, Add Promissory Note)'],
              ]}
            />
            <SubHeading>ComakerForm — the one Add / Edit Co-maker</SubHeading>
            {demoComaker ? (
              <ComakerForm
                value={demoComaker}
                onChange={(fields) => setDemoComaker((current) => current && { ...current, ...fields })}
                onCancel={() => setDemoComaker(null)}
                onSave={() => {
                  setDemoComaker(null);
                  showToast('Co-maker saved');
                }}
              />
            ) : (
              <Box>
                <Button variant="outlined" onClick={() => setDemoComaker(createComakerEntry())} sx={outlinedNavyButtonSx}>
                  Open the Co-maker form
                </Button>
              </Box>
            )}
            <Spec
              rows={[
                ['Component', <span key="value"><code>ComakerForm({'{ value, onChange, onCancel, onSave, saveLabel? }'})</code> · <code>ComakerFields({'{ value, onChange }'})</code> (fields only)</span>],
                ['Source', <span key="value"><code>sections/admin/comakers/comaker-form.tsx</code> · type + hydrate in <code>comakers/comaker.ts</code></span>],
                ['Fields', 'First Name * · Middle Name · Last Name * / Prefix ▾ · Suffix · Relationship to Borrower / Birthdate · Birthplace · Citizenship / Civil Status ▾ · Contact Number · Monthly Income ₱ / Complete Address (row) / Occupation: Employer / Business Name · Years in Employment / Business · Primary ID / Secondary ID · Remarks (2 cols)'],
                ['Rules', 'the same fields on every page — never a page-specific co-maker form · Save disabled until First and Last Name · completeName rebuilt from the name parts · saveLabel "Save Signatory" for the PN signatories'],
                ['Used in', 'Call Report item 9 (ComakerFields) · Application Profile Co-Maker (same fields in its list form) · Amortization Schedule · PN & Disclosure (Signatories, Co-makers)'],
              ]}
            />
            <SubHeading>AdminTableEditRow — edit a table row in place</SubHeading>
            <AdminTableCard compact>
              <TableHead>
                <TableRow sx={adminTableHeadRowSx}>
                  <TableCell>Collateral</TableCell>
                  <TableCell align="right" sx={{ width: 150 }}>
                    Market Value
                  </TableCell>
                  <TableCell align="right" sx={{ width: 88 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {demoRows.map((row) => {
                  const open = demoRowEdit?.id === row.id;
                  return [
                    <TableRow key={row.id} sx={{ ...adminTableBodyRowSx(), ...(open && adminTableEditingRowSx) }}>
                      <TableCell>
                        <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>{row.refNo}</Typography>
                        <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{row.type}</Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ fontSize: 13, fontWeight: 700, color: '#1C2A6E', fontVariantNumeric: 'tabular-nums' }}>
                        ₱{Number(row.value).toLocaleString()}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          aria-label={`Edit ${row.refNo}`}
                          disabled={!!demoRowEdit}
                          onClick={() => setDemoRowEdit({ id: row.id, refNo: row.refNo, value: row.value })}
                          sx={adminRowIconButtonSx}
                        >
                          <Iconify icon="solar:pen-bold-duotone" width={18} />
                        </IconButton>
                        <IconButton size="small" aria-label={`Remove ${row.refNo}`} disabled={!!demoRowEdit} onClick={() => showToast('Removed (demo)', 'deleted')} sx={adminRowIconButtonSx}>
                          <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
                        </IconButton>
                      </TableCell>
                    </TableRow>,
                    open && demoRowEdit && (
                      <AdminTableEditRow
                        key={`${row.id}-edit`}
                        colSpan={3}
                        saveDisabled={!demoRowEdit.refNo.trim()}
                        onCancel={() => setDemoRowEdit(null)}
                        onSave={() => {
                          setDemoRows((current) => current.map((item) => (item.id === row.id ? { ...item, refNo: demoRowEdit.refNo.trim(), value: demoRowEdit.value } : item)));
                          setDemoRowEdit(null);
                          showToast('Row updated');
                        }}
                      >
                        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
                          <TextField size="small" label="TCT / Ref. No." value={demoRowEdit.refNo} onChange={(event) => setDemoRowEdit((current) => current && { ...current, refNo: event.target.value })} InputLabelProps={{ shrink: true }} sx={adminFieldSx} />
                          <TextField size="small" label="Market Value" value={demoRowEdit.value} onChange={(event) => setDemoRowEdit((current) => current && { ...current, value: event.target.value.replace(/\D/g, '') })} InputLabelProps={{ shrink: true }} sx={adminFieldSx} />
                        </Box>
                      </AdminTableEditRow>
                    ),
                  ];
                })}
              </TableBody>
            </AdminTableCard>
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminTableEditRow({'{ colSpan, saveLabel?, onCancel, onSave, saveDisabled?, children }'})</code> · G45</span>],
                ['Source', <code key="value">components/admin-ui/admin-table.tsx</code>],
                ['Specs', 'Edit opens the fields in a full-width row right under that line, inside the table (colSpan) · a full-width grey band (#F5F6FA) under the row, edge to edge — no white margin, no card · the edited row in the same grey · a very subtle dashed line (#EEF0F5), edge to edge, between the row and its form · Cancel small grey + Save Changes small navy · the edited row takes adminTableEditingRowSx (grid tables: adminGridEditingRowSx) · one edit at a time — the other rows\' actions and Add are disabled'],
                ['Row actions', <span key="value">small neutral <code>IconButton</code>s with <code>adminRowIconButtonSx</code> — pencil / trash (solar bold-duotone, 18px), light grey #A0A7B5 → navy on hover, never red; no outlined text buttons</span>],
                ['Fields', 'adminFieldSx, size small, 12px gaps, three per row (the in-place edit fields)'],
                ['Used in', 'reviews-approval-collateral (Collateral Amendments)'],
              ]}
            />
            <SubHeading>AdminEntryCard + AdminAddEntryButton — repeatable entries</SubHeading>
            <Stack spacing={1.5}>
              {demoEntries.map((entry, index) => (
                <AdminEntryCard key={entry} label={`Loan ${index + 1}`} onRemove={() => setDemoEntries((current) => current.filter((item) => item !== entry))}>
                  <Typography sx={{ fontSize: 13, color: '#5A6273' }}>Fields of {entry} go here.</Typography>
                </AdminEntryCard>
              ))}
              <Box>
                <AdminAddEntryButton label="Add Loan" onClick={() => setDemoEntries((current) => [...current, `Entry ${String.fromCharCode(65 + current.length)}`])} />
              </Box>
            </Stack>
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminEntryCard({'{ label, title?, onRemove?, children }'})</code> + <code>AdminAddEntryButton</code> · G20</span>],
                ['Source', <code key="value">components/admin-ui/admin-cards.tsx</code>],
                ['Specs', 'card #FAFBFD, 1px #EEF0F5, radius 12px, p 16 · info badge label · Remove: small text button + trash, neutral #5A6273, hover #F5F6FA (never red)'],
                ['Used in', 'bank-loans-modal, application-validation-card, application-profile-view (list editors)'],
              ]}
            />
            <SubHeading>AdminFormGroupLabel with an action — Add on the title row</SubHeading>
            <Stack spacing={1.5}>
              <AdminFormGroupLabel
                title="Co-makers"
                hint="From the Call Report — add, change or remove"
                action={<AdminAddEntryButton label="Add Co-maker" onClick={() => showToast('Co-maker form opened')} />}
              />
              <Typography sx={{ fontSize: 13, color: '#5A6273' }}>The group’s entries go here (one line each; their fields open only to add or edit).</Typography>
            </Stack>
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminFormGroupLabel({'{ index?, title, hint?, action? }'})</code> · G19 · <code>AdminAddEntryButton({'{ label, onClick, disabled? }'})</code> · G20</span>],
                ['Source', <code key="value">components/admin-ui/admin-cards.tsx</code>],
                ['Specs', 'title 11.5/800 uppercase #3B4256 · hint 11.5 #9AA2B4 · action at the right of the same row (ml auto), never under the list · Add disabled while an entry is being added or edited'],
                ['Used in', 'amortization-detail-view (Co-makers → Add Co-maker)'],
              ]}
            />
            <SubHeading>AdminPreviewCard with a title and a second button — Edit + Preview</SubHeading>
            <Stack spacing={1.5}>
              <AdminPreviewCard
                title="Promissory Note"
                text="PN No. PGFC-2026-000123 · for Home Renovation / Construction — edit the Loan Purpose and signatories, or preview the note."
                secondary={{ label: 'Edit', icon: 'solar:pen-bold-duotone', onClick: () => showToast('Edit modal opened') }}
                buttonLabel="Preview"
                onClick={() => showToast('Preview opened')}
              />
              <AdminPreviewCard icon="solar:bill-list-bold-duotone" title="Disclosure Statement" text="R.A. 3765 Truth in Lending · net proceeds ₱1,250,000.00, computed from the Amortization Schedule." buttonLabel="Preview" onClick={() => showToast('Preview opened')} />
            </Stack>
            <Spec
              rows={[
                ['Component', <span key="value"><code>AdminPreviewCard({'{ text, buttonLabel, onClick, icon?, disabled?, disabledText?, secondary?, title? }'})</code> · G9</span>],
                ['Source', <code key="value">components/admin-ui/admin-cards.tsx</code>],
                ['Specs', 'title? (2026-12-23) → card title (cardTitle) over the text as its subtitle (denseSubtitle), no leading icon; without a title: icon 18 + text 13 #5A6273 left · buttons right, outlined navy, same size · secondary { label, onClick, icon?, disabled? } sits before the main button (default icon pen) · several documents on one page = one titled card each, alike; no details on the card — the edit opens a modal'],
                ['Used in', 'pn-disclosure-detail-view (Promissory Note: Edit + Preview · Disclosure Statement: Preview)'],
              ]}
            />
            <AdminTableEmptyState compact icon="solar:document-text-bold-duotone" title="No promissory notes yet" description="Upload the signed promissory note with remarks." action={<AdminAddEntryButton label="Add Promissory Note" onClick={() => showToast('Promissory note added')} />} />
          </Stack>
        </SectionCard>

        {/* Component registry ------------------------------------ */}
        <SectionCard
          title="Component registry — G2 to G42"
          subtitle="Every shared admin component with its G-number (docs/225), its source file and the screens that use it. Start a UI audit here."
        >
          <FieldColumnTable
            labelColumn={false}
            dashed
            columns={['G', 'Component', 'Purpose', 'Source', 'Used in']}
            template="56px minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1.2fr) minmax(0, 1.6fr)"
            rows={COMPONENT_REGISTRY.map((item) => [item.g, item.name, item.purpose, item.source, item.usedIn])}
          />
          <ShowcaseNote>G1, G8 and G15 are not used in docs/225; G34 (AdminTabs) was added and removed on 2026-11-13. The Sticky modal header (G17) is a pattern, not a component.</ShowcaseNote>
        </SectionCard>

        {/* Navigation & workflow ------------------------------------- */}
        <SectionCard
          title="Navigation & workflow patterns"
          subtitle="docs/225 §10. No breadcrumbs, tabs, or steppers in the admin portal."
        >
          <SubHeading>Floating settings popover</SubHeading>
          <Typography sx={{ fontSize: 13, color: '#5A6273', lineHeight: 1.6, mb: 2.5 }}>
            Bottom-right gear button. Contains: <strong>Menu navigation</strong> (top / side nav-mode
            toggle), <strong>Page actions</strong> (per-page dev/test actions like &ldquo;Fill with
            Sample Data&rdquo;), and <strong>Reference → View design system</strong> (this page).
            It stays on top of modals (<code>zIndex.modal + 1</code>; its popover opens over the
            modal), so a modal registers its own sample action while open. Fill with Sample Data is
            only ever here — never a button inside a modal or card.
          </Typography>

          <SubHeading>Top nav — the ⋯ menu</SubHeading>
          <Stack direction="row" spacing={3} alignItems="center" sx={{ mb: 1, px: 2, height: 52, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: 'common.white', width: 'fit-content' }}>
            {['Dashboard', 'Application', 'Request', 'Loan Processing'].map((label) => (
              <Typography key={label} sx={{ fontSize: 14, fontWeight: 600, color: '#5A6273' }}>{label}</Typography>
            ))}
            <Box sx={{ width: 36, height: 36, borderRadius: '10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#1C2A6E', bgcolor: '#EEF1FE' }}>
              <Iconify icon="eva:more-horizontal-fill" width={22} />
            </Box>
          </Stack>
          <Typography sx={{ fontSize: 13, color: '#5A6273', lineHeight: 1.6, mb: 2.5 }}>
            Icon-only 36px button (solid <code>eva:more-horizontal-fill</code> — the duotone dots had a lighter middle dot), 10px radius, <code>#F1F3F8</code> on hover, <code>#EEF1FE</code> while open or on one of its pages. Menu: <strong>Negative List</strong> · <strong>Legal Document Management</strong> (<code>moreItems</code>, <code>config-nav-admin.tsx</code>). The side nav shows it as a &ldquo;More&rdquo; section.
          </Typography>

          <SubHeading>Decision gate — Proceed / Disapprove card</SubHeading>
          <Box sx={{ mt: 1, p: 2.25, borderRadius: '12px', bgcolor: '#FAFBFD', border: '1px solid #EEF0F5' }}>
            <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A', mb: 0.5 }}>
              Proceed application?
            </Typography>
            <Typography sx={{ fontSize: 13.5, color: '#8891A6', mb: 2 }}>
              A single card at the end of a review page. Not gated on document completeness.
            </Typography>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" rowGap={1.5}>
              <Button
                variant="contained"
                startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
                sx={{ bgcolor: '#12B76A', borderRadius: '10px', px: 2.5, '&:hover': { bgcolor: '#0C8A4F' } }}
              >
                Endorse
              </Button>
              <Button
                variant="outlined"
                startIcon={<Iconify icon="solar:close-circle-bold-duotone" width={18} />}
                sx={{ color: '#5A6273', borderColor: '#C7CCDA', borderRadius: '10px', px: 2.5, '&:hover': { color: '#1C2A6E', borderColor: '#1C2A6E', bgcolor: '#F5F7FF' } }}
              >
                Disapprove
              </Button>
            </Stack>
          </Box>
          <ShowcaseNote>Mock — real buttons, no state change. Disapprove normally opens a reason ConfirmDialog.</ShowcaseNote>
        </SectionCard>

        {/* Loading / empty / error --------------------------------- */}
        <SectionCard
          title="Loading, empty & error states"
          subtitle="Admin state is synchronous localStorage — there are no loading spinners or skeletons."
        >
          <Stack spacing={1.5}>
            <EmptyStateBox label="Nothing waiting on you yet." />
            <CalloutBox tone="error">
              An error / adverse finding is a TONE_COLORS.error tinted box, or a red terminal-state
              screen after a decision. Not a toast.
            </CalloutBox>
            <Box sx={{ p: 2, borderRadius: '11px', bgcolor: '#F5F6FA', border: '1px dashed #E1E4ED' }}>
              <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>
                No &ldquo;loading&hellip;&rdquo; state exists. If a future change introduces real
                latency, add a pattern to docs/225 §9 first.
              </Typography>
            </Box>
          </Stack>
        </SectionCard>

        {/* Accessibility states ----------------------------------- */}
        <SectionCard
          title="Accessibility states"
          subtitle="A floor, not a formal audit. docs/225 §11."
        >
          <SubHeading>Visible focus</SubHeading>
          <Typography sx={{ fontSize: 12.5, color: '#8891A6', mb: 1 }}>
            Tab to these — MUI&apos;s default focus ring is kept, not suppressed.
          </Typography>
          <Stack direction="row" gap={1.5} flexWrap="wrap" sx={{ mb: 2.5 }}>
            <Button variant="contained" sx={{ bgcolor: '#1C2A6E', borderRadius: '10px', px: 2.5 }}>
              Focusable button
            </Button>
            <Button variant="outlined" sx={{ ...outlinedNavyButtonSx, px: 2 }}>
              Focusable link-style
            </Button>
            <IconButton size="small" sx={iconButtonBorderedSx} aria-label="More actions">
              <Iconify icon="eva:more-vertical-fill" width={18} />
            </IconButton>
          </Stack>

          <SubHeading>Colour + label — status never by colour alone</SubHeading>
          <Stack direction="row" gap={1.25} flexWrap="wrap">
            <StatusBadge tone="success" label="Approved" icon="solar:check-circle-bold-duotone" />
            <StatusBadge tone="error" label="Rejected" icon="solar:close-circle-bold-duotone" />
          </Stack>
          <ShowcaseNote>
            No recorded WCAG contrast pass; #8891A6 on white is borderline — meta/secondary text only.
            No systematic screen-reader pass.
          </ShowcaseNote>
        </SectionCard>

        {/* Responsive note --------------------------------------- */}
        <SectionCard
          title="Responsive"
          subtitle="Desktop-first. Built for a reviewer at maxWidth='lg'."
        >
          <Typography sx={{ fontSize: 13, color: '#5A6273', lineHeight: 1.6 }}>
            There is no mobile-specific admin layout. Narrow-viewport behaviour only has to stay
            usable: horizontal stacks reflow to vertical (
            <code>direction={'{{ xs: \'column\', sm: \'row\' }}'}</code>), grids drop columns, and
            wide tables scroll inside their own <code>overflowX: auto</code> container — the page body
            never scrolls sideways. A full device-frame preview is out of scope for this showcase.
          </Typography>
        </SectionCard>

        {/* Real screen examples --------------------------------- */}
        <SectionCard title="Real screen examples" subtitle="Reference implementations — open in a new tab.">
          <Stack spacing={1}>
            <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
              • <code>/admin/credit-checking</code> — the queue table recipe + StatusBadge Status column
            </Typography>
            <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
              • any <code>/admin/applications/[id]/financial-evaluation</code> — the page shell,
              CollapsibleSection cards with subtitle/headerAction, the Proceed/Disapprove card
            </Typography>
            <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
              • <code>/admin/applications/[id]/credit-checking</code> — Bureau Reports tables +
              the AI-review tinted callout
            </Typography>
          </Stack>
        </SectionCard>

        {/* Component / source mapping --------------------------- */}
        <SectionCard title="Component / source mapping" subtitle="Component → source → related token → feature-note doc → screens.">
          <Box sx={{ border: '1px solid #EBEDF3', borderRadius: '16px', overflow: 'hidden' }}>
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 760 }}>
                <TableHead>
                  <TableRow
                    sx={adminTableHeadRowSx}
                  >
                    <TableCell>Component</TableCell>
                    <TableCell>Source</TableCell>
                    <TableCell>Token</TableCell>
                    <TableCell>Doc</TableCell>
                    <TableCell>Screens</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {SOURCE_MAP.map((r) => (
                    <TableRow
                      key={r.component}
                      sx={{ '&:last-of-type td': { borderBottom: 0 }, '& td': { borderColor: '#EEF0F5', fontSize: 12.5, color: '#5A6273', py: 1.375, px: 2, verticalAlign: 'top' } }}
                    >
                      <TableCell sx={{ fontWeight: 600, color: '#14172A' }}>{r.component}</TableCell>
                      <TableCell><code>{r.source}</code></TableCell>
                      <TableCell><code>{r.token}</code></TableCell>
                      <TableCell>{r.doc}</TableCell>
                      <TableCell>{r.screens}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </SectionCard>

        {/* Known exceptions & simulated behaviour --------------- */}
        <SectionCard title="Known exceptions & simulated behaviour" subtitle="docs/225 §13 – §14.">
          <SubHeading>Known exceptions</SubHeading>
          <Stack component="ul" spacing={0.75} sx={{ m: 0, mt: 1, mb: 3, pl: 2.5 }}>
            {KNOWN_EXCEPTIONS.map((x) => (
              <Typography key={x} component="li" sx={{ fontSize: 12.5, color: '#5A6273', lineHeight: 1.55 }}>
                {x}
              </Typography>
            ))}
          </Stack>

          <SubHeading>Simulated / showcase-only</SubHeading>
          <Stack component="ul" spacing={0.75} sx={{ m: 0, mt: 1, pl: 2.5 }}>
            {SIMULATED.map((x) => (
              <Typography key={x} component="li" sx={{ fontSize: 12.5, color: '#5A6273', lineHeight: 1.55 }}>
                {x}
              </Typography>
            ))}
          </Stack>
        </SectionCard>

        <Divider sx={{ borderColor: '#EEF0F5' }} />
        <Typography sx={{ fontSize: 12.5, color: '#98A1B3', textAlign: 'center' }}>
          Canonical rules and rationale: {DOC_PATH}
        </Typography>
      </Stack>

      {toastElement}
      <ConfirmDialog
        open={confirmTone !== null}
        onClose={() => setConfirmTone(null)}
        title={confirmTone === 'destructive' ? 'Disapprove this application?' : confirmTone === 'delete' ? 'Delete this document?' : 'Approve this request?'}
        content={
          confirmTone === 'destructive'
            ? 'This routes the application to Reconsideration. (Showcase — nothing happens.)'
            : confirmTone === 'delete'
              ? 'It is removed from the application’s documents. Delete is navy, never red. (Showcase — nothing happens.)'
              : 'This advances the application to the next step. (Showcase — nothing happens.)'
        }
        action={
          <Button
            variant="contained"
            onClick={() => setConfirmTone(null)}
            sx={
              confirmTone === 'destructive'
                ? confirmDialogActionToneSx.destructive
                : confirmDialogActionToneSx.default
            }
          >
            Confirm
          </Button>
        }
      />
    </Container>
  );
}
