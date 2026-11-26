import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Sample templates (2026-11-26) — one per legal document the Credit Approval can request, until
// the legal team provides theirs. Each is HTML with {{field}} placeholders; the Generate modal
// fills the fields (prefilled from the application), renderTemplate puts them in.

export type LegalContext = {
  borrower: string;
  address: string;
  amount: string;
  term: string;
  rate: string;
  collateral: string;
  tct: string;
  spouse: string;
  date: string;
};

export type LegalTemplateField = {
  key: string;
  label: string;
  kind?: 'text' | 'date' | 'money';
  /** Takes the whole row in the form. */
  span?: 12;
  required?: boolean;
  /** Prefilled from the application. */
  from?: keyof LegalContext;
};

export type LegalTemplate = { key: LegalDocument; title: string; fields: LegalTemplateField[]; body: string };

const LENDER = 'Prime Global Finance Corp.';
const f = (key: string, label: string, from?: keyof LegalContext, extra: Partial<LegalTemplateField> = {}): LegalTemplateField => ({
  key,
  label,
  from,
  required: true,
  ...extra,
});

export const LEGAL_TEMPLATES: Record<LegalDocument, LegalTemplate> = {
  'promissory-note': {
    key: 'promissory-note',
    title: 'Promissory Note',
    fields: [
      f('borrower', 'Borrower', 'borrower'),
      f('amount', 'Principal Amount', 'amount', { kind: 'money' }),
      f('rate', 'Interest Rate (% p.a.)', 'rate'),
      f('term', 'Term (months)', 'term'),
      f('date', 'Date', 'date', { kind: 'date' }),
      f('address', 'Address', 'address', { span: 12 }),
    ],
    body: `<p>For value received, I, <b>{{borrower}}</b>, of {{address}}, promise to pay ${LENDER} the principal sum of <b>PHP {{amount}}</b>, with interest at {{rate}}% per annum, in {{term}} monthly installments, starting one month from {{date}}.</p>
<p>Failure to pay any installment when due makes the whole balance immediately due and demandable.</p>`,
  },
  'disclosure-statement': {
    key: 'disclosure-statement',
    title: 'Disclosure Statement on Loan / Credit Transaction',
    fields: [
      f('borrower', 'Borrower', 'borrower'),
      f('amount', 'Amount to be Financed', 'amount', { kind: 'money' }),
      f('rate', 'Interest Rate (% p.a.)', 'rate'),
      f('term', 'Term (months)', 'term'),
      f('charges', 'Finance Charges (PHP)', undefined, { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
    ],
    body: `<p>As required by the Truth in Lending Act (R.A. 3765), ${LENDER} discloses to <b>{{borrower}}</b>:</p>
<ul><li>Amount to be financed: PHP {{amount}}</li><li>Interest rate: {{rate}}% per annum</li><li>Term: {{term}} months</li><li>Finance charges: PHP {{charges}}</li></ul>
<p>Received a copy on {{date}}.</p>`,
  },
  'real-estate-mortgage': {
    key: 'real-estate-mortgage',
    title: 'Real Estate Mortgage',
    fields: [
      f('borrower', 'Mortgagor', 'borrower'),
      f('spouse', 'Spouse', 'spouse', { required: false }),
      f('tct', 'TCT No.', 'tct'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
      f('location', 'Property Location', 'address', { span: 12 }),
    ],
    body: `<p><b>{{borrower}}</b>, with the marital consent of {{spouse}}, mortgages to ${LENDER} the parcel of land covered by <b>{{tct}}</b>, located at {{location}}, as security for a loan of <b>PHP {{amount}}</b>.</p>
<p>Executed on {{date}}.</p>`,
  },
  'chattel-mortgage': {
    key: 'chattel-mortgage',
    title: 'Chattel Mortgage',
    fields: [
      f('borrower', 'Mortgagor', 'borrower'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
      f('chattel', 'Chattel (description, plate / serial no.)', 'collateral', { span: 12 }),
    ],
    body: `<p><b>{{borrower}}</b> mortgages to ${LENDER} the following personal property: {{chattel}}, as security for a loan of <b>PHP {{amount}}</b>, under the Chattel Mortgage Law (Act 1508).</p>
<p>Executed on {{date}}.</p>`,
  },
  'deed-of-assignment': {
    key: 'deed-of-assignment',
    title: 'Deed of Assignment',
    fields: [
      f('borrower', 'Assignor', 'borrower'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
      f('assigned', 'Rights / Receivables Assigned', 'collateral', { span: 12 }),
    ],
    body: `<p><b>{{borrower}}</b> assigns to ${LENDER} all rights over {{assigned}}, as security for a loan of <b>PHP {{amount}}</b>.</p>
<p>Executed on {{date}}.</p>`,
  },
  'continuing-suretyship': {
    key: 'continuing-suretyship',
    title: 'Continuing Suretyship Agreement',
    fields: [
      f('surety', 'Surety', 'spouse'),
      f('borrower', 'Principal Debtor', 'borrower'),
      f('amount', 'Amount Guaranteed', 'amount', { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
    ],
    body: `<p><b>{{surety}}</b> binds himself / herself jointly and severally with <b>{{borrower}}</b> for the payment to ${LENDER} of all obligations up to <b>PHP {{amount}}</b>, now or hereafter incurred.</p>
<p>Executed on {{date}}.</p>`,
  },
  'spousal-consent': {
    key: 'spousal-consent',
    title: 'Spousal Consent',
    fields: [
      f('spouse', 'Spouse', 'spouse'),
      f('borrower', 'Borrower', 'borrower'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
    ],
    body: `<p>I, <b>{{spouse}}</b>, spouse of <b>{{borrower}}</b>, consent to the loan of <b>PHP {{amount}}</b> from ${LENDER} and to the security given for it.</p>
<p>Signed on {{date}}.</p>`,
  },
  'board-resolution': {
    key: 'board-resolution',
    title: "Board Resolution / Secretary's Certificate",
    fields: [
      f('corporation', 'Corporation', 'borrower'),
      f('signatory', 'Authorized Signatory'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date of Resolution', 'date', { kind: 'date' }),
    ],
    body: `<p>RESOLVED, that <b>{{corporation}}</b> borrow from ${LENDER} the amount of <b>PHP {{amount}}</b>, and that <b>{{signatory}}</b> be authorized to sign every document for it.</p>
<p>Adopted on {{date}}. Certified by the Corporate Secretary.</p>`,
  },
};

/** The template's fields, prefilled from the application where it says so. */
export function prefillFields(key: LegalDocument, context: LegalContext): Record<string, string> {
  return Object.fromEntries(LEGAL_TEMPLATES[key].fields.map((field) => [field.key, field.from ? context[field.from] ?? '' : '']));
}

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The template's body with the fields put in (escaped); a blank field reads as a line to fill. */
export function renderTemplate(key: LegalDocument, fields: Record<string, string>): string {
  const money = new Set(LEGAL_TEMPLATES[key].fields.filter((field) => field.kind === 'money').map((field) => field.key));
  // A money field reads 150,000.00; anything else as typed.
  const show = (name: string, value: string) => {
    const amount = Number(value.replace(/,/g, ''));
    return money.has(name) && Number.isFinite(amount) ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : value;
  };
  return LEGAL_TEMPLATES[key].body.replace(/\{\{(\w+)\}\}/g, (_, name: string) => (fields[name]?.trim() ? escape(show(name, fields[name].trim())) : '__________'));
}
