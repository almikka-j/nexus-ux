import { parsePlaceholders, typedFieldsFor } from './template-placeholders';

import type { LegalDocument } from '../credit-approval/credit-approval-types';
import type { ManagedTemplate, TemplateVersion, TypedFieldConfig } from './template-placeholders';

// Fill with Sample Data on Legal Document Management (2026-12-04): a template for each of the eight
// legal documents, laid out so every status and situation shows —
//   Published (one with an earlier version in its history) · Draft over a published version (v1 in
//   use) · Draft with nothing published (sample in use) · Draft with a placeholder to fix (Publish
//   disabled, "did you mean …") · Unpublished with the earlier version back in use · Unpublished
//   with nothing published (sample in use).
// SAMPLE wording, for the demo — not the legal team's forms.

type Spec = {
  docKey: LegalDocument;
  title: string;
  paragraphs: string[];
  /** Per version, oldest first. */
  versions: { status: TemplateVersion['status']; daysAgo: number; remarks: string; fileName: string }[];
  /** Label / type / default / help changes over the inferred set-up. */
  fields?: Record<string, Partial<TypedFieldConfig>>;
};

const BY = 'Legal Department';

const SPECS: Spec[] = [
  {
    docKey: 'promissory-note',
    title: 'Promissory Note',
    paragraphs: [
      'PN No. ${application.no} · ${date.today_words}',
      'FOR VALUE RECEIVED, I, ${borrower.name}, of legal age, residing at ${borrower.address}, promise to pay PRIME GLOBAL FINANCE CORP. the sum of PESOS: ${loan.amount_words} (PHP ${loan.amount}), with interest at ${loan.interest_rate}% per annum, in ${loan.term} monthly installments of PHP ${monthly_amortization}, the first due on ${first_due_date_words}.',
      'Any installment not paid when due bears a penalty of ${penalty_rate}% per month.',
      'Signed for the lender by ${lender_signatory}, ${lender_signatory_position}.',
    ],
    versions: [
      { status: 'published', daysAgo: 21, remarks: 'First upload of the legal team’s Promissory Note.', fileName: 'Promissory Note v1.docx' },
      { status: 'published', daysAgo: 6, remarks: 'Penalty clause reworded; first due date added.', fileName: 'Promissory Note v2.docx' },
    ],
    fields: {
      monthly_amortization: { label: 'Monthly Amortization', type: 'amount', help: 'From the amortization schedule' },
      first_due_date: { label: 'First Due Date', type: 'date' },
      penalty_rate: { label: 'Penalty Rate (% per month)', type: 'number', defaultValue: '3' },
      lender_signatory: { label: 'Lender Signatory', defaultValue: 'Juan Dela Cruz' },
    },
  },
  {
    docKey: 'disclosure-statement',
    title: 'Disclosure Statement',
    paragraphs: [
      'DISCLOSURE STATEMENT ON LOAN / CREDIT TRANSACTION (R.A. No. 3765)',
      'Borrower: ${borrower.name} · Application No. ${application.no}',
      'Amount to be financed: PHP ${loan.amount} · Term: ${loan.term} months · Interest rate: ${loan.interest_rate}% per annum',
      'Non-interest finance charges: PHP ${finance_charges} · Net proceeds: PHP ${net_proceeds}',
    ],
    versions: [{ status: 'published', daysAgo: 14, remarks: 'Format per R.A. 3765 (Truth in Lending Act).', fileName: 'Disclosure Statement.docx' }],
    fields: {
      finance_charges: { label: 'Non-interest Finance Charges', type: 'amount' },
      net_proceeds: { label: 'Net Proceeds', type: 'amount' },
    },
  },
  {
    docKey: 'real-estate-mortgage',
    title: 'Real Estate Mortgage',
    paragraphs: [
      'KNOW ALL MEN BY THESE PRESENTS: ${borrower.name}, of legal age, residing at ${borrower.address} (the MORTGAGOR), with the consent of the spouse ${borrower.spouse}, mortgages to PRIME GLOBAL FINANCE CORP. (the MORTGAGEE) the property covered by ${collateral.tct_no}, ${collateral.description}, registered with the Registry of Deeds of ${registry_of_deeds}.',
      'This mortgage secures the loan of PESOS: ${loan.amount_words} (PHP ${loan.amount}).',
      'All the collateral:',
      '${collateral.list}',
      'Photo of the title: ${title_screenshot:15cm}',
      'For the MORTGAGEE: ${mortgagee_signatory}, ${mortgagee_signatory_position}.',
    ],
    versions: [
      { status: 'published', daysAgo: 18, remarks: 'Legal team’s REM form.', fileName: 'REM v1.docx' },
      { status: 'draft', daysAgo: 1, remarks: 'Adding every title (collateral list) and the title photo.', fileName: 'REM v2 draft.docx' },
    ],
    fields: {
      registry_of_deeds: { label: 'Registry of Deeds', help: 'City / province of the Registry' },
      title_screenshot: { label: 'Title (screenshot)', help: 'One image per title, in order' },
      mortgagee_signatory: { label: 'Mortgagee Signatory', defaultValue: 'Juan Dela Cruz' },
    },
  },
  {
    docKey: 'chattel-mortgage',
    title: 'Chattel Mortgage',
    paragraphs: [
      'CHATTEL MORTGAGE: ${borrower.name}, residing at ${borrower.address}, mortgages to PRIME GLOBAL FINANCE CORP. the motor vehicle / machinery: ${chattel_description}, Plate / Serial No. ${plate_no}.',
      'To secure the loan of PHP ${loan.amount} for ${loan.term} months.',
      'AFFIDAVIT OF GOOD FAITH — sworn on ${date.today_words}.',
    ],
    versions: [{ status: 'draft', daysAgo: 2, remarks: 'Not yet reviewed by the Head, Legal.', fileName: 'Chattel Mortgage draft.docx' }],
    fields: {
      chattel_description: { label: 'Chattel Description', help: 'Make, model, year' },
      plate_no: { label: 'Plate / Serial No.' },
    },
  },
  {
    docKey: 'deed-of-assignment',
    title: 'Deed of Assignment',
    paragraphs: [
      'DEED OF ASSIGNMENT: ${borrower.name} (the ASSIGNOR) assigns to PRIME GLOBAL FINANCE CORP. all rights to ${assigned_receivables}, as security for the loan of PHP ${loan.amount} (Application No. ${application.no}).',
      'Done on ${date.today_words}.',
    ],
    versions: [
      { status: 'published', daysAgo: 30, remarks: 'Legal team’s Deed of Assignment.', fileName: 'Deed of Assignment v1.docx' },
      { status: 'unpublished', daysAgo: 4, remarks: 'Receivables clause changed — taken back for review.', fileName: 'Deed of Assignment v2.docx' },
    ],
    fields: { assigned_receivables: { label: 'Assigned Receivables', help: 'e.g. Receivables from the client’s customers' } },
  },
  {
    docKey: 'continuing-suretyship',
    title: 'Continuing Suretyship Agreement',
    paragraphs: [
      'CONTINUING SURETYSHIP: ${surety_name}, residing at ${surety_address}, binds himself / herself jointly and severally (solidarily) with ${borrower.name} for the loan of PHP ${loan.amount}.',
    ],
    versions: [{ status: 'unpublished', daysAgo: 9, remarks: 'Withdrawn — wording under legal review.', fileName: 'Suretyship.docx' }],
    fields: { surety_name: { label: 'Surety' }, surety_address: { label: 'Surety Address' } },
  },
  {
    docKey: 'spousal-consent',
    title: 'Spousal Consent',
    paragraphs: [
      'SPOUSAL CONSENT: I, ${borrower.spouse}, spouse of ${borrower.name}, consent to the loan of PHP ${loan.amount} and to the mortgage of ${collateral.description} (${collateral.tct_no}).',
      'Signed on ${date.today_words}.',
    ],
    versions: [{ status: 'published', daysAgo: 12, remarks: 'Legal team’s Spousal Consent.', fileName: 'Spousal Consent.docx' }],
  },
  {
    docKey: 'board-resolution',
    title: "Board Resolution / Secretary's Certificate",
    paragraphs: [
      'SECRETARY’S CERTIFICATE: I, ${corporate_secretary}, Corporate Secretary of ${corporation_name}, certify that the Board, on ${board_meeting_date_words}, authorized ${borower.name} to borrow PHP ${loan.amount} from PRIME GLOBAL FINANCE CORP.',
    ],
    // ${borower.name} is misspelt on purpose — the draft can't be published until it is fixed.
    versions: [{ status: 'draft', daysAgo: 1, remarks: 'Uploaded for checking.', fileName: "Secretary's Certificate draft.docx" }],
    fields: { corporate_secretary: { label: 'Corporate Secretary' }, corporation_name: { label: 'Corporation' } },
  },
];

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function buildSampleTemplates(now = Date.now()): ManagedTemplate[] {
  const at = (daysAgo: number) => new Date(now - daysAgo * 24 * 60 * 60 * 1000).toISOString();
  return SPECS.map((spec, index) => {
    const text = spec.paragraphs.join('\n\n');
    const html = spec.paragraphs.map((paragraph) => `<p>${escape(paragraph)}</p>`).join('');
    const fields = typedFieldsFor(parsePlaceholders(text)).map((field) => ({ ...field, ...spec.fields?.[field.name] }));
    const versions: TemplateVersion[] = spec.versions.map((version, at_) => ({
      version: at_ + 1,
      status: version.status,
      publishedAt: version.status === 'draft' ? null : at(version.daysAgo),
      fileName: version.fileName,
      fileSize: 18_000 + index * 2_300 + at_ * 900,
      uploadedAt: at(version.daysAgo),
      uploadedBy: BY,
      html,
      text,
      fields,
      remarks: version.remarks,
    }));
    return {
      id: `tpl-sample-${spec.docKey}`,
      docKey: spec.docKey,
      title: spec.title,
      status: 'active',
      createdAt: versions[0].uploadedAt,
      updatedAt: versions[versions.length - 1].uploadedAt,
      versions,
      sample: true,
    };
  });
}
