import type { GeneratedDocKey } from './legal-types';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Sample templates — one per legal document the Credit Approval can request, plus the Approval
// Letter — until the legal team provides theirs. Written like the real instruments (2026-12-03):
// parties, WITNESSETH, numbered provisions, signature blocks, instrumental witnesses and the
// notarial acknowledgment (a jurat for the Secretary's Certificate). Each is HTML with {{field}}
// placeholders; the Generate modal fills the fields (prefilled from the application) and
// renderTemplate puts them in, with the amount in words and the payment figures worked out.
// Details the system does not know (the lender's office and signatory, penalty and attorney's-fee
// rates, the Registry of Deeds, the notary) are left as blank lines for the legal team.
// FOR LEGAL REVIEW — samples, not approved forms.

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

export type LegalTemplate = {
  key: GeneratedDocKey;
  title: string;
  fields: LegalTemplateField[];
  body: string;
  /** A letter: a letterhead instead of the centred title. */
  letter?: boolean;
};

const LENDER = 'PRIME GLOBAL FINANCE CORP.';
const f = (key: string, label: string, from?: keyof LegalContext, extra: Partial<LegalTemplateField> = {}): LegalTemplateField => ({
  key,
  label,
  from,
  required: true,
  ...extra,
});

// ----------------------------------------------------------------------
// Building blocks — inline styles, so the preview, the print (PDF) and Word (.doc) look alike.

const BLANK = '____________________';
const p = (html: string) => `<p style="text-align:justify;margin:0 0 12px;">${html}</p>`;
const center = (html: string) => `<p style="text-align:center;margin:0 0 12px;">${html}</p>`;
const numbered = (items: string[]) =>
  items.map((item, index) => `<p style="text-align:justify;margin:0 0 10px;padding-left:28px;text-indent:-28px;">${index + 1}.&nbsp;&nbsp;${item}</p>`).join('\n');

const LENDER_PARTY = `<b>${LENDER}</b>, a financing company duly organized and existing under the laws of the Republic of the Philippines, with principal office at ${BLANK}, represented herein by its ${BLANK}, ${BLANK}`;

function signature(name: string, caption: string) {
  return `<td style="width:50%;padding:40px 18px 0;vertical-align:top;text-align:center;"><div style="border-top:1px solid #111;padding-top:4px;font-weight:bold;text-transform:uppercase;">${name}</div><div style="font-size:10.5pt;">${caption}</div></td>`;
}
/** Signature blocks, two per row. */
function signatures(...blocks: string[]) {
  const rows: string[] = [];
  for (let at = 0; at < blocks.length; at += 2) rows.push(`<tr>${blocks[at]}${blocks[at + 1] ?? '<td style="width:50%;"></td>'}</tr>`);
  return `<table style="width:100%;border-collapse:collapse;margin-top:8px;">${rows.join('')}</table>`;
}
const WITNESSES = `${center('<span style="font-size:11pt;">SIGNED IN THE PRESENCE OF:</span>').replace('margin:0 0 12px', 'margin:28px 0 0')}${signatures(signature('&nbsp;', 'Witness'), signature('&nbsp;', 'Witness'))}`;

const VENUE = `<p style="margin:36px 0 12px;">REPUBLIC OF THE PHILIPPINES )<br/>${BLANK}&nbsp;&nbsp;&nbsp;&nbsp;) S.S.</p>`;
const NOTARIAL_REGISTER = `<p style="margin:16px 0 0;font-size:11pt;">Doc. No. ______;<br/>Page No. ______;<br/>Book No. ______;<br/>Series of ______.</p>`;
const NOTARY = signatures('<td style="width:50%;"></td>', signature('Notary Public', 'Until December 31, ______ · PTR No. ______ · IBP No. ______ · Roll No. ______'));

/** The notarial acknowledgment (the 2004 Rules on Notarial Practice) for the parties named. */
function acknowledgment(parties: string[]) {
  const rows = parties
    .map((name) => `<tr><td style="border:1px solid #111;padding:4px 8px;">${name}</td><td style="border:1px solid #111;padding:4px 8px;">&nbsp;</td><td style="border:1px solid #111;padding:4px 8px;">&nbsp;</td></tr>`)
    .join('');
  return `<div style="margin-top:36px;border-top:1px dashed #999;padding-top:8px;">${VENUE}
${center('<b>ACKNOWLEDGMENT</b>')}
${p(`BEFORE ME, a Notary Public for and in ${BLANK}, this ______ day of ____________, ______, personally appeared:`)}
<table style="width:100%;border-collapse:collapse;margin:0 0 12px;font-size:11pt;"><tr><th style="border:1px solid #111;padding:4px 8px;text-align:left;">Name</th><th style="border:1px solid #111;padding:4px 8px;text-align:left;">Competent Evidence of Identity</th><th style="border:1px solid #111;padding:4px 8px;text-align:left;">Date / Place Issued</th></tr>${rows}</table>
${p('known to me and to me known through competent evidence of identity to be the same persons who executed the foregoing instrument, and they acknowledged to me that the same is their free and voluntary act and deed, and that of the entity they represent.')}
${p('This instrument, consisting of ______ pages including the page on which this acknowledgment is written, has been signed on each and every page by the parties and their instrumental witnesses, and sealed with my notarial seal.')}
${p('WITNESS MY HAND AND SEAL on the date and at the place first above written.')}
${NOTARY}
${NOTARIAL_REGISTER}</div>`;
}

/** The jurat — a sworn certificate (Secretary's Certificate). */
function jurat(affiant: string) {
  return `<div style="margin-top:36px;border-top:1px dashed #999;padding-top:8px;">${VENUE}
${p(`SUBSCRIBED AND SWORN to before me this ______ day of ____________, ______, at ${BLANK}, affiant <b>${affiant}</b> exhibiting to me competent evidence of identity ${BLANK} issued on ${BLANK} at ${BLANK}.`)}
${NOTARY}
${NOTARIAL_REGISTER}</div>`;
}

// ----------------------------------------------------------------------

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
      f('spouse', 'Co-Maker / Spouse', 'spouse', { required: false }),
      f('address', 'Address', 'address', { span: 12 }),
    ],
    body: `<table style="width:100%;border-collapse:collapse;margin:0 0 16px;"><tr><td>PN No. __________</td><td style="text-align:right;"><b>PHP {{amount}}</b></td></tr><tr><td></td><td style="text-align:right;">${BLANK}, Philippines<br/>{{date}}</td></tr></table>
${p(`FOR VALUE RECEIVED, I/We, <b>{{borrower}}</b>, of legal age, Filipino, with residence at {{address}} (the "BORROWER"), jointly and severally promise to pay to the order of <b>${LENDER}</b> (the "LENDER"), at its office at ${BLANK}, the principal sum of <b>PESOS: {{amount_words}} (PHP {{amount}})</b>, Philippine currency, with interest at the rate of <b>{{rate}}% per annum</b>, payable in <b>{{term}}</b> equal monthly installments of <b>PHP {{amortization}}</b> each, the first installment falling due one (1) month from the date hereof and every month thereafter until fully paid.`)}
${numbered([
  `Any installment not paid when due shall bear a penalty charge of ______% per month on the amount due, from the due date until fully paid, without prejudice to the other rights of the LENDER.`,
  `Failure to pay any installment, interest or charge when due shall make the entire unpaid balance, with accrued interest and charges, immediately due and demandable without need of demand or notice.`,
  `If this note is referred to an attorney for collection, the BORROWER shall pay attorney's fees of ______% of the total amount due, but not less than PHP ${BLANK}, plus the costs of suit.`,
  `The BORROWER waives presentment for payment, demand, protest and notice of protest and of dishonor. Any extension, renewal or partial payment shall not release the BORROWER from liability.`,
  `Any action arising from this note shall be brought exclusively in the proper courts of ${BLANK}, to the exclusion of all other venues.`,
  `The BORROWER consents to the LENDER's collection, use and disclosure of the BORROWER's personal information for the purposes of this loan, in accordance with the Data Privacy Act of 2012 (R.A. No. 10173).`,
])}
${signatures(signature('{{borrower}}', 'Borrower'), signature('{{spouse}}', 'Co-Maker / Spouse'))}
${WITNESSES}
${acknowledgment(['{{borrower}}', '{{spouse}}'])}`,
  },
  'disclosure-statement': {
    key: 'disclosure-statement',
    title: 'Disclosure Statement on Loan / Credit Transaction',
    fields: [
      f('borrower', 'Borrower', 'borrower'),
      f('amount', 'Amount to be Financed', 'amount', { kind: 'money' }),
      f('rate', 'Interest Rate (% p.a.)', 'rate'),
      f('term', 'Term (months)', 'term'),
      f('charges', 'Non-Interest Finance Charges (PHP)', undefined, { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
    ],
    body: `${center('<i>(As required by the Truth in Lending Act, R.A. No. 3765)</i>')}
<table style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:11.5pt;">
<tr><td style="border:1px solid #111;padding:6px 8px;width:60%;">Name of Borrower</td><td style="border:1px solid #111;padding:6px 8px;"><b>{{borrower}}</b></td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">1. Amount of Loan (Principal)</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">PHP {{amount}}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">2. Finance Charges<br/>&nbsp;&nbsp;&nbsp;a. Interest ({{rate}}% per annum, diminishing balance)<br/>&nbsp;&nbsp;&nbsp;b. Non-interest charges (service fee, documentary stamp tax, notarial fees, others)</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;"><br/>PHP {{interest_total}}<br/>PHP {{charges}}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;"><b>Total Finance Charges</b></td><td style="border:1px solid #111;padding:6px 8px;text-align:right;"><b>PHP {{total_finance}}</b></td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">3. Net Proceeds of the Loan (1 less 2.b)</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">PHP {{net_proceeds}}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">4. Payment Schedule</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">{{term}} monthly installments of PHP {{amortization}}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">5. Total Amount to be Paid</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">PHP {{total_payments}}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">6. Effective Interest Rate</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">{{rate}}% per annum</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">7. Additional charges in case of late payment / default</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">______% per month on the amount due</td></tr>
</table>
${p('<b>CERTIFIED CORRECT:</b>')}
${signatures(signature('&nbsp;', `For ${LENDER} · Authorized Officer`))}
${p('<br/>I ACKNOWLEDGE RECEIPT of a copy of this statement before the consummation of the credit transaction, and that I understand and fully agree to its terms.')}
${signatures(signature('{{borrower}}', 'Borrower · Signature over Printed Name'), signature('{{date}}', 'Date'))}`,
  },
  'real-estate-mortgage': {
    key: 'real-estate-mortgage',
    title: 'Deed of Real Estate Mortgage',
    fields: [
      f('borrower', 'Mortgagor', 'borrower'),
      f('spouse', 'Spouse', 'spouse', { required: false }),
      f('tct', 'TCT No.', 'tct'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
      f('location', 'Property Location', 'address', { span: 12 }),
    ],
    body: `${p('<b>KNOW ALL MEN BY THESE PRESENTS:</b>')}
${p(`This DEED OF REAL ESTATE MORTGAGE is made and executed on {{date}} at ${BLANK}, Philippines, by and between:`)}
${p(`<b>{{borrower}}</b>, of legal age, Filipino, married to <b>{{spouse}}</b>, with residence at {{location}}, hereinafter called the "MORTGAGOR";`)}
${center('– and –')}
${p(`${LENDER_PARTY}, hereinafter called the "MORTGAGEE".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `The MORTGAGOR is the registered owner of a parcel of land, with all the improvements thereon, covered by <b>Transfer Certificate of Title No. {{tct}}</b> of the Registry of Deeds for ${BLANK}, located at {{location}} (the "PROPERTY").`,
  `For and in consideration of a loan in the principal amount of <b>PESOS: {{amount_words}} (PHP {{amount}})</b> granted by the MORTGAGEE, the MORTGAGOR hereby constitutes a FIRST MORTGAGE on the PROPERTY in favor of the MORTGAGEE, as security for the payment of the loan, its interest, charges and all other obligations of the MORTGAGOR, including renewals, extensions and restructurings thereof.`,
  `The MORTGAGOR warrants that the PROPERTY is free from all liens and encumbrances, and shall not sell, lease or further encumber it without the MORTGAGEE's prior written consent.`,
  `The MORTGAGOR shall pay the real property taxes on the PROPERTY when due, and shall keep the improvements insured against fire and other risks with an insurer acceptable to the MORTGAGEE, with the MORTGAGEE as beneficiary.`,
  `Should the MORTGAGOR fail to pay any obligation secured hereby when due, the MORTGAGEE may foreclose this mortgage judicially or extrajudicially under Act No. 3135, as amended, and the MORTGAGOR appoints the MORTGAGEE as attorney-in-fact for this purpose.`,
  `This mortgage shall be registered with the Registry of Deeds and annotated on the title at the MORTGAGOR's expense, and shall be released upon full payment of all the obligations it secures.`,
])}
${p('IN WITNESS WHEREOF, the parties have signed this instrument on the date and at the place first above written.')}
${signatures(signature('{{borrower}}', 'Mortgagor'), signature(LENDER, 'Mortgagee · by its Authorized Representative'))}
${p('<br/>WITH MY MARITAL CONSENT:')}
${signatures(signature('{{spouse}}', 'Spouse of the Mortgagor'))}
${WITNESSES}
${acknowledgment(['{{borrower}}', '{{spouse}}', `For ${LENDER}`])}`,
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
    body: `${p('<b>KNOW ALL MEN BY THESE PRESENTS:</b>')}
${p(`This CHATTEL MORTGAGE is made and executed on {{date}} at ${BLANK}, Philippines, by and between <b>{{borrower}}</b>, of legal age, Filipino, hereinafter called the "MORTGAGOR", and ${LENDER_PARTY}, hereinafter called the "MORTGAGEE".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `For and in consideration of a loan of <b>PESOS: {{amount_words}} (PHP {{amount}})</b>, the MORTGAGOR hereby constitutes a chattel mortgage, under the Chattel Mortgage Law (Act No. 1508), in favor of the MORTGAGEE over the following personal property (the "CHATTEL"):<br/><br/><b>{{chattel}}</b>`,
  `The MORTGAGOR warrants that the MORTGAGOR is the absolute owner of the CHATTEL, which is free from liens and encumbrances, and shall keep it in good condition at ${BLANK}, and shall not remove, sell or encumber it without the MORTGAGEE's written consent.`,
  `The MORTGAGOR shall insure the CHATTEL against loss or damage with an insurer acceptable to the MORTGAGEE, with the MORTGAGEE as beneficiary.`,
  `Upon default, the MORTGAGEE may take possession of the CHATTEL and foreclose this mortgage as provided by law, and the MORTGAGOR shall pay any deficiency.`,
  `This mortgage shall be registered with the Chattel Mortgage Registry (and, for a motor vehicle, the Land Transportation Office) at the MORTGAGOR's expense.`,
])}
${signatures(signature('{{borrower}}', 'Mortgagor'), signature(LENDER, 'Mortgagee · by its Authorized Representative'))}
${center('<b>AFFIDAVIT OF GOOD FAITH</b>').replace('margin:0 0 12px', 'margin:28px 0 12px')}
${p('We, the MORTGAGOR and the MORTGAGEE, severally swear that the foregoing mortgage is made for the purpose of securing the obligation specified therein, that the obligation is just and valid, and that the mortgage is not entered into for the purpose of fraud.')}
${signatures(signature('{{borrower}}', 'Mortgagor'), signature(LENDER, 'Mortgagee'))}
${WITNESSES}
${acknowledgment(['{{borrower}}', `For ${LENDER}`])}`,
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
    body: `${p('<b>KNOW ALL MEN BY THESE PRESENTS:</b>')}
${p(`This DEED OF ASSIGNMENT is made and executed on {{date}} at ${BLANK}, Philippines, by <b>{{borrower}}</b>, of legal age, Filipino, hereinafter called the "ASSIGNOR", in favor of ${LENDER_PARTY}, hereinafter called the "ASSIGNEE".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `As security for a loan of <b>PESOS: {{amount_words}} (PHP {{amount}})</b> granted by the ASSIGNEE, and all its interest and charges, the ASSIGNOR hereby assigns, transfers and conveys to the ASSIGNEE all of the ASSIGNOR's rights, title and interest in and to: <b>{{assigned}}</b> (the "ASSIGNED RIGHTS").`,
  `The ASSIGNOR warrants that the ASSIGNED RIGHTS are valid and existing, free from any lien, and have not been assigned to anyone else.`,
  `The ASSIGNOR authorizes the ASSIGNEE to notify the obligors of this assignment and to collect and receive all amounts due under the ASSIGNED RIGHTS, and appoints the ASSIGNEE as attorney-in-fact for this purpose.`,
  `Amounts collected shall be applied to the ASSIGNOR's obligations to the ASSIGNEE. Upon full payment of the loan, the ASSIGNED RIGHTS shall revert to the ASSIGNOR.`,
])}
${p('IN WITNESS WHEREOF, the parties have signed this instrument on the date and at the place first above written.')}
${signatures(signature('{{borrower}}', 'Assignor'), signature(LENDER, 'Assignee · by its Authorized Representative'))}
${WITNESSES}
${acknowledgment(['{{borrower}}', `For ${LENDER}`])}`,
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
    body: `${p('<b>KNOW ALL MEN BY THESE PRESENTS:</b>')}
${p(`This CONTINUING SURETYSHIP AGREEMENT is made and executed on {{date}} at ${BLANK}, Philippines, by <b>{{surety}}</b>, of legal age, Filipino, hereinafter called the "SURETY", in favor of ${LENDER_PARTY}, hereinafter called the "CREDITOR".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `In consideration of the credit accommodations granted and to be granted by the CREDITOR to <b>{{borrower}}</b> (the "DEBTOR"), the SURETY binds himself / herself <b>jointly and severally (solidarily)</b> with the DEBTOR for the punctual payment of all the DEBTOR's obligations to the CREDITOR, up to a maximum of <b>PESOS: {{amount_words}} (PHP {{amount}})</b>, plus interest, penalties, attorney's fees and costs.`,
  `This is a CONTINUING suretyship: it covers obligations now existing and those incurred hereafter, including renewals, extensions and restructurings, and remains in force until all such obligations are fully paid.`,
  `The CREDITOR may proceed directly against the SURETY without first proceeding against the DEBTOR or any collateral; the SURETY waives the benefit of excussion and notice of the DEBTOR's default, and any extension granted to the DEBTOR shall not release the SURETY.`,
  `Any action arising from this agreement shall be brought exclusively in the proper courts of ${BLANK}.`,
])}
${signatures(signature('{{surety}}', 'Surety'), signature(LENDER, 'Creditor · by its Authorized Representative'))}
${WITNESSES}
${acknowledgment(['{{surety}}', `For ${LENDER}`])}`,
  },
  'spousal-consent': {
    key: 'spousal-consent',
    title: 'Spousal (Marital) Consent',
    fields: [
      f('spouse', 'Spouse', 'spouse'),
      f('borrower', 'Borrower', 'borrower'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date', 'date', { kind: 'date' }),
    ],
    body: `${p('<b>KNOW ALL MEN BY THESE PRESENTS:</b>')}
${p(`I, <b>{{spouse}}</b>, of legal age, Filipino, legally married to <b>{{borrower}}</b>, with residence at ${BLANK}, do hereby state that:`)}
${numbered([
  `My spouse, <b>{{borrower}}</b>, has applied for and been granted a loan of <b>PESOS: {{amount_words}} (PHP {{amount}})</b> by <b>${LENDER}</b>.`,
  `As required by the Family Code of the Philippines for the encumbrance of our community / conjugal property, I hereby give my full and unconditional consent to the said loan and to the mortgage, assignment or other security given for it, including its renewals and extensions.`,
  `I have read and understood the loan documents, and I bind myself to their terms insofar as our community / conjugal property is concerned.`,
])}
${p('IN WITNESS WHEREOF, I have signed this instrument on {{date}} at ' + BLANK + ', Philippines.')}
${signatures(signature('{{spouse}}', 'Spouse'), signature('{{borrower}}', 'Borrower · Conforme'))}
${WITNESSES}
${acknowledgment(['{{spouse}}', '{{borrower}}'])}`,
  },
  'board-resolution': {
    key: 'board-resolution',
    title: "Secretary's Certificate",
    fields: [
      f('corporation', 'Corporation', 'borrower'),
      f('signatory', 'Authorized Signatory'),
      f('amount', 'Loan Amount', 'amount', { kind: 'money' }),
      f('date', 'Date of Resolution', 'date', { kind: 'date' }),
    ],
    body: `${p(`I, ${BLANK}, of legal age, Filipino, the duly elected and incumbent Corporate Secretary of <b>{{corporation}}</b> (the "CORPORATION"), a corporation duly organized and existing under the laws of the Philippines, with principal office at ${BLANK}, under oath, hereby certify that:`)}
${p(`At the meeting of the Board of Directors of the CORPORATION held on <b>{{date}}</b>, at which a quorum was present and acting throughout, the following resolutions were unanimously approved and adopted:`)}
${p(`"<b>RESOLVED</b>, as it is hereby resolved, that the CORPORATION borrow from <b>${LENDER}</b> the amount of <b>PESOS: {{amount_words}} (PHP {{amount}})</b>, under such terms and conditions as may be agreed upon;`)}
${p(`<b>RESOLVED FURTHER</b>, that <b>{{signatory}}</b>, ${BLANK} (position), be, as he / she is hereby, authorized to negotiate, sign, execute and deliver, for and on behalf of the CORPORATION, the promissory note, mortgage and all other documents required for the loan, and to do all acts necessary to carry out these resolutions;`)}
${p(`<b>RESOLVED FINALLY</b>, that these resolutions shall remain in force until revoked in writing and the revocation received by ${LENDER}."`)}
${p('The foregoing resolutions have not been amended or revoked and are in full force and effect.')}
${p(`IN WITNESS WHEREOF, I have signed this certificate on ____________ at ${BLANK}, Philippines.`)}
${signatures('<td style="width:50%;"></td>', signature('&nbsp;', 'Corporate Secretary'))}
${jurat('the Corporate Secretary')}`,
  },
};

/** The Approval Letter (Reviews and Approval) — a letter on the lender's letterhead with a conforme,
 * made by the same generator (Generate → For Signing → Signed, PDF / DOCX). */
const APPROVAL_LETTER: LegalTemplate = {
  key: 'approval-letter',
  title: 'Loan Approval Letter',
  letter: true,
  fields: [
    f('borrower', 'Borrower', 'borrower'),
    f('amount', 'Approved Amount', 'amount', { kind: 'money' }),
    f('rate', 'Interest Rate (% p.a.)', 'rate'),
    f('term', 'Term (months)', 'term'),
    f('date', 'Date', 'date', { kind: 'date' }),
    f('address', 'Address', 'address', { span: 12 }),
    f('collateral', 'Collateral', 'collateral', { span: 12 }),
    f('conditions', 'Conditions', undefined, { span: 12, required: false }),
  ],
  body: `<div style="text-align:center;border-bottom:2px solid #1C2A6E;padding-bottom:8px;margin-bottom:24px;"><div style="font-size:16pt;font-weight:bold;letter-spacing:0.06em;color:#1C2A6E;">${LENDER}</div><div style="font-size:10pt;">${BLANK} · ${BLANK}</div></div>
<p style="margin:0 0 16px;">{{date}}</p>
<p style="margin:0 0 16px;"><b>{{borrower}}</b><br/>{{address}}</p>
<p style="margin:0 0 16px;"><b>Re: Approval of Loan Application</b></p>
${p('Dear {{borrower}}:')}
${p(`We are pleased to inform you that your loan application has been <b>APPROVED</b> by ${LENDER}, subject to the following terms and conditions:`)}
<table style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:11.5pt;">
<tr><td style="border:1px solid #111;padding:6px 8px;width:40%;">Approved Amount</td><td style="border:1px solid #111;padding:6px 8px;"><b>PHP {{amount}}</b> (PESOS: {{amount_words}})</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">Interest Rate</td><td style="border:1px solid #111;padding:6px 8px;">{{rate}}% per annum</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">Term</td><td style="border:1px solid #111;padding:6px 8px;">{{term}} months</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">Monthly Amortization</td><td style="border:1px solid #111;padding:6px 8px;">PHP {{amortization}}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">Collateral</td><td style="border:1px solid #111;padding:6px 8px;">{{collateral}}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">Other Conditions</td><td style="border:1px solid #111;padding:6px 8px;">{{conditions}}</td></tr>
</table>
${p('The release of the loan is subject to the signing of the loan and security documents, the registration and annotation of the mortgage, the payment of the applicable fees, and the submission of any remaining requirements.')}
${p(`This approval is valid for ______ days from the date of this letter. Please signify your conformity by signing below and returning a copy to us.`)}
${p('Very truly yours,')}
<table style="width:100%;border-collapse:collapse;"><tr>${signature('&nbsp;', `Authorized Officer · ${LENDER}`)}<td style="width:50%;"></td></tr></table>
${p('<br/><b>CONFORME:</b>')}
${signatures(signature('{{borrower}}', 'Borrower · Signature over Printed Name'), signature('&nbsp;', 'Date'))}`,
};

/** Every template the shared generator knows — the legal documents and the Approval Letter. */
export const DOCUMENT_TEMPLATES: Record<GeneratedDocKey, LegalTemplate> = { ...LEGAL_TEMPLATES, 'approval-letter': APPROVAL_LETTER };

/** The template's fields, prefilled from the application where it says so. */
export function prefillFields(key: GeneratedDocKey, context: LegalContext): Record<string, string> {
  return Object.fromEntries(DOCUMENT_TEMPLATES[key].fields.map((field) => [field.key, field.from ? context[field.from] ?? '' : '']));
}

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const toNumber = (value: string | undefined) => {
  const parsed = Number(String(value ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(parsed) && String(value ?? '').trim() ? parsed : null;
};
const money = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ONES = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
const TENS = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
function under1000(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const words = [hundred ? `${ONES[hundred]} HUNDRED` : ''];
  if (rest < 20) words.push(ONES[rest]);
  else words.push(`${TENS[Math.floor(rest / 10)]}${rest % 10 ? `-${ONES[rest % 10]}` : ''}`);
  return words.filter(Boolean).join(' ');
}
/** 150000.5 → "ONE HUNDRED FIFTY THOUSAND AND 50/100" (the peso amount in words on the documents). */
export function amountInWords(value: number): string {
  const pesos = Math.floor(value);
  const centavos = Math.round((value - pesos) * 100);
  const scales = ['', 'THOUSAND', 'MILLION', 'BILLION'];
  const parts: string[] = [];
  let rest = pesos;
  for (let at = 0; rest > 0 && at < scales.length; at += 1) {
    const chunk = rest % 1000;
    if (chunk) parts.unshift(`${under1000(chunk)}${scales[at] ? ` ${scales[at]}` : ''}`);
    rest = Math.floor(rest / 1000);
  }
  return `${parts.join(' ') || 'ZERO'} AND ${String(centavos).padStart(2, '0')}/100`;
}

/** Figures the documents state, worked out from the fields: the amount in words and — with a rate
 * and a term — the monthly amortization (diminishing balance), total interest and payments, and
 * with non-interest charges the total finance charges and the net proceeds. */
export function derivedFields(fields: Record<string, string>): Record<string, string> {
  const amount = toNumber(fields.amount);
  const rate = toNumber(fields.rate);
  const term = toNumber(fields.term);
  const charges = toNumber(fields.charges) ?? 0;
  const derived: Record<string, string> = {};
  if (amount === null) return derived;
  derived.amount_words = amountInWords(amount);
  if (rate !== null && term) {
    const monthly = rate / 12 / 100;
    const amortization = monthly ? (amount * monthly) / (1 - (1 + monthly) ** -term) : amount / term;
    const total = amortization * term;
    derived.amortization = money(amortization);
    derived.total_payments = money(total);
    derived.interest_total = money(total - amount);
    derived.total_finance = money(total - amount + charges);
  }
  derived.net_proceeds = money(amount - charges);
  return derived;
}

/** The template's body with the fields put in (escaped); a blank field reads as a line to fill. */
export function renderTemplate(key: GeneratedDocKey, fields: Record<string, string>): string {
  const moneyFields = new Set(DOCUMENT_TEMPLATES[key].fields.filter((field) => field.kind === 'money').map((field) => field.key));
  const derived = derivedFields(fields);
  // A money field reads 150,000.00; anything else as typed; the worked-out figures as they are.
  const show = (name: string, value: string) => {
    const amount = Number(value.replace(/,/g, ''));
    return moneyFields.has(name) && Number.isFinite(amount) ? money(amount) : value;
  };
  return DOCUMENT_TEMPLATES[key].body.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    if (fields[name]?.trim()) return escape(show(name, fields[name].trim()));
    if (derived[name]) return escape(derived[name]);
    return '__________';
  });
}
