import type { GeneratedDocKey } from './legal-types';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Sample templates — one per legal document the Credit Approval can request, plus the Approval
// Letter — until the legal team provides theirs. Written like the real instruments (2026-12-03):
// parties, WITNESSETH, numbered provisions, signature blocks, instrumental witnesses and the
// notarial acknowledgment (a jurat for the Secretary's Certificate). Each is HTML with ${field}
// placeholders (the format the uploaded .docx templates use, 2026-12-04 — template-placeholders.ts); the Generate modal fills the fields (prefilled from the application) and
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
  /** For the uploaded templates' system fields (2026-12-04, template-placeholders.ts). */
  applicationNo?: string;
  mobile?: string;
  email?: string;
  tin?: string;
  /** Every offered collateral, one per line. */
  collateralList?: string;
};

export type LegalTemplateField = {
  key: string;
  label: string;
  /** 'html': put in as it is — only for values the system builds (escaped part by part), never typed.
   * 'signatory': one of LEGAL_SIGNATORIES (its name; `${key}_position` gives the position).
   * 'image': a JSON list of image data URLs, printed one after another. */
  kind?: 'text' | 'date' | 'money' | 'number' | 'signatory' | 'image' | 'html';
  /** Takes the whole row in the form. */
  span?: 12;
  required?: boolean;
  /** Prefilled from the application. */
  from?: keyof LegalContext;
  /** The value it starts with when nothing comes from the application (uploaded templates). */
  initial?: string;
  /** A line under the field in the Generate modal. */
  help?: string;
};

export type LegalTemplate = {
  key: GeneratedDocKey;
  title: string;
  fields: LegalTemplateField[];
  body: string;
  /** A letter: a letterhead instead of the centred title. */
  letter?: boolean;
  /** An uploaded template (Legal Document Management): `id@version`, kept on what it generates. */
  source?: string;
};

const LENDER = 'PRIME GLOBAL FINANCE CORP.';
/** The Approval Letter's contact line — as written in PGFC's template (NEXUS Approval Letter). */
const LETTER_CONTACT = 'Renita Tanayan at mobile number 09190882494';
/** A placeholder as the body writes it — `${name}` (a JS template literal would fill it in). */
const v = (name: string) => `\${${name}}`;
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
    body: `<table style="width:100%;border-collapse:collapse;margin:0 0 16px;"><tr><td>PN No. __________</td><td style="text-align:right;"><b>PHP \${amount}</b></td></tr><tr><td></td><td style="text-align:right;">${BLANK}, Philippines<br/>\${date}</td></tr></table>
${p(`FOR VALUE RECEIVED, I/We, <b>\${borrower}</b>, of legal age, Filipino, with residence at \${address} (the "BORROWER"), jointly and severally promise to pay to the order of <b>${LENDER}</b> (the "LENDER"), at its office at ${BLANK}, the principal sum of <b>PESOS: \${amount_words} (PHP \${amount})</b>, Philippine currency, with interest at the rate of <b>\${rate}% per annum</b>, payable in <b>\${term}</b> equal monthly installments of <b>PHP \${amortization}</b> each, the first installment falling due one (1) month from the date hereof and every month thereafter until fully paid.`)}
${numbered([
  `Any installment not paid when due shall bear a penalty charge of ______% per month on the amount due, from the due date until fully paid, without prejudice to the other rights of the LENDER.`,
  `Failure to pay any installment, interest or charge when due shall make the entire unpaid balance, with accrued interest and charges, immediately due and demandable without need of demand or notice.`,
  `If this note is referred to an attorney for collection, the BORROWER shall pay attorney's fees of ______% of the total amount due, but not less than PHP ${BLANK}, plus the costs of suit.`,
  `The BORROWER waives presentment for payment, demand, protest and notice of protest and of dishonor. Any extension, renewal or partial payment shall not release the BORROWER from liability.`,
  `Any action arising from this note shall be brought exclusively in the proper courts of ${BLANK}, to the exclusion of all other venues.`,
  `The BORROWER consents to the LENDER's collection, use and disclosure of the BORROWER's personal information for the purposes of this loan, in accordance with the Data Privacy Act of 2012 (R.A. No. 10173).`,
])}
${signatures(signature(v('borrower'), 'Borrower'), signature(v('spouse'), 'Co-Maker / Spouse'))}
${WITNESSES}
${acknowledgment([v('borrower'), v('spouse')])}`,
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
<tr><td style="border:1px solid #111;padding:6px 8px;width:60%;">Name of Borrower</td><td style="border:1px solid #111;padding:6px 8px;"><b>\${borrower}</b></td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">1. Amount of Loan (Principal)</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">PHP \${amount}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">2. Finance Charges<br/>&nbsp;&nbsp;&nbsp;a. Interest (\${rate}% per annum, diminishing balance)<br/>&nbsp;&nbsp;&nbsp;b. Non-interest charges (service fee, documentary stamp tax, notarial fees, others)</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;"><br/>PHP \${interest_total}<br/>PHP \${charges}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;"><b>Total Finance Charges</b></td><td style="border:1px solid #111;padding:6px 8px;text-align:right;"><b>PHP \${total_finance}</b></td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">3. Net Proceeds of the Loan (1 less 2.b)</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">PHP \${net_proceeds}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">4. Payment Schedule</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">\${term} monthly installments of PHP \${amortization}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">5. Total Amount to be Paid</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">PHP \${total_payments}</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">6. Effective Interest Rate</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">\${rate}% per annum</td></tr>
<tr><td style="border:1px solid #111;padding:6px 8px;">7. Additional charges in case of late payment / default</td><td style="border:1px solid #111;padding:6px 8px;text-align:right;">______% per month on the amount due</td></tr>
</table>
${p('<b>CERTIFIED CORRECT:</b>')}
${signatures(signature('&nbsp;', `For ${LENDER} · Authorized Officer`))}
${p('<br/>I ACKNOWLEDGE RECEIPT of a copy of this statement before the consummation of the credit transaction, and that I understand and fully agree to its terms.')}
${signatures(signature(v('borrower'), 'Borrower · Signature over Printed Name'), signature(v('date'), 'Date'))}`,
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
${p(`This DEED OF REAL ESTATE MORTGAGE is made and executed on \${date} at ${BLANK}, Philippines, by and between:`)}
${p(`<b>\${borrower}</b>, of legal age, Filipino, married to <b>\${spouse}</b>, with residence at \${location}, hereinafter called the "MORTGAGOR";`)}
${center('– and –')}
${p(`${LENDER_PARTY}, hereinafter called the "MORTGAGEE".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `The MORTGAGOR is the registered owner of a parcel of land, with all the improvements thereon, covered by <b>Transfer Certificate of Title No. \${tct}</b> of the Registry of Deeds for ${BLANK}, located at \${location} (the "PROPERTY").`,
  `For and in consideration of a loan in the principal amount of <b>PESOS: \${amount_words} (PHP \${amount})</b> granted by the MORTGAGEE, the MORTGAGOR hereby constitutes a FIRST MORTGAGE on the PROPERTY in favor of the MORTGAGEE, as security for the payment of the loan, its interest, charges and all other obligations of the MORTGAGOR, including renewals, extensions and restructurings thereof.`,
  `The MORTGAGOR warrants that the PROPERTY is free from all liens and encumbrances, and shall not sell, lease or further encumber it without the MORTGAGEE's prior written consent.`,
  `The MORTGAGOR shall pay the real property taxes on the PROPERTY when due, and shall keep the improvements insured against fire and other risks with an insurer acceptable to the MORTGAGEE, with the MORTGAGEE as beneficiary.`,
  `Should the MORTGAGOR fail to pay any obligation secured hereby when due, the MORTGAGEE may foreclose this mortgage judicially or extrajudicially under Act No. 3135, as amended, and the MORTGAGOR appoints the MORTGAGEE as attorney-in-fact for this purpose.`,
  `This mortgage shall be registered with the Registry of Deeds and annotated on the title at the MORTGAGOR's expense, and shall be released upon full payment of all the obligations it secures.`,
])}
${p('IN WITNESS WHEREOF, the parties have signed this instrument on the date and at the place first above written.')}
${signatures(signature(v('borrower'), 'Mortgagor'), signature(LENDER, 'Mortgagee · by its Authorized Representative'))}
${p('<br/>WITH MY MARITAL CONSENT:')}
${signatures(signature(v('spouse'), 'Spouse of the Mortgagor'))}
${WITNESSES}
${acknowledgment([v('borrower'), v('spouse'), `For ${LENDER}`])}`,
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
${p(`This CHATTEL MORTGAGE is made and executed on \${date} at ${BLANK}, Philippines, by and between <b>\${borrower}</b>, of legal age, Filipino, hereinafter called the "MORTGAGOR", and ${LENDER_PARTY}, hereinafter called the "MORTGAGEE".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `For and in consideration of a loan of <b>PESOS: \${amount_words} (PHP \${amount})</b>, the MORTGAGOR hereby constitutes a chattel mortgage, under the Chattel Mortgage Law (Act No. 1508), in favor of the MORTGAGEE over the following personal property (the "CHATTEL"):<br/><br/><b>\${chattel}</b>`,
  `The MORTGAGOR warrants that the MORTGAGOR is the absolute owner of the CHATTEL, which is free from liens and encumbrances, and shall keep it in good condition at ${BLANK}, and shall not remove, sell or encumber it without the MORTGAGEE's written consent.`,
  `The MORTGAGOR shall insure the CHATTEL against loss or damage with an insurer acceptable to the MORTGAGEE, with the MORTGAGEE as beneficiary.`,
  `Upon default, the MORTGAGEE may take possession of the CHATTEL and foreclose this mortgage as provided by law, and the MORTGAGOR shall pay any deficiency.`,
  `This mortgage shall be registered with the Chattel Mortgage Registry (and, for a motor vehicle, the Land Transportation Office) at the MORTGAGOR's expense.`,
])}
${signatures(signature(v('borrower'), 'Mortgagor'), signature(LENDER, 'Mortgagee · by its Authorized Representative'))}
${center('<b>AFFIDAVIT OF GOOD FAITH</b>').replace('margin:0 0 12px', 'margin:28px 0 12px')}
${p('We, the MORTGAGOR and the MORTGAGEE, severally swear that the foregoing mortgage is made for the purpose of securing the obligation specified therein, that the obligation is just and valid, and that the mortgage is not entered into for the purpose of fraud.')}
${signatures(signature(v('borrower'), 'Mortgagor'), signature(LENDER, 'Mortgagee'))}
${WITNESSES}
${acknowledgment([v('borrower'), `For ${LENDER}`])}`,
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
${p(`This DEED OF ASSIGNMENT is made and executed on \${date} at ${BLANK}, Philippines, by <b>\${borrower}</b>, of legal age, Filipino, hereinafter called the "ASSIGNOR", in favor of ${LENDER_PARTY}, hereinafter called the "ASSIGNEE".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `As security for a loan of <b>PESOS: \${amount_words} (PHP \${amount})</b> granted by the ASSIGNEE, and all its interest and charges, the ASSIGNOR hereby assigns, transfers and conveys to the ASSIGNEE all of the ASSIGNOR's rights, title and interest in and to: <b>\${assigned}</b> (the "ASSIGNED RIGHTS").`,
  `The ASSIGNOR warrants that the ASSIGNED RIGHTS are valid and existing, free from any lien, and have not been assigned to anyone else.`,
  `The ASSIGNOR authorizes the ASSIGNEE to notify the obligors of this assignment and to collect and receive all amounts due under the ASSIGNED RIGHTS, and appoints the ASSIGNEE as attorney-in-fact for this purpose.`,
  `Amounts collected shall be applied to the ASSIGNOR's obligations to the ASSIGNEE. Upon full payment of the loan, the ASSIGNED RIGHTS shall revert to the ASSIGNOR.`,
])}
${p('IN WITNESS WHEREOF, the parties have signed this instrument on the date and at the place first above written.')}
${signatures(signature(v('borrower'), 'Assignor'), signature(LENDER, 'Assignee · by its Authorized Representative'))}
${WITNESSES}
${acknowledgment([v('borrower'), `For ${LENDER}`])}`,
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
${p(`This CONTINUING SURETYSHIP AGREEMENT is made and executed on \${date} at ${BLANK}, Philippines, by <b>\${surety}</b>, of legal age, Filipino, hereinafter called the "SURETY", in favor of ${LENDER_PARTY}, hereinafter called the "CREDITOR".`)}
${center('<b>WITNESSETH:</b>')}
${numbered([
  `In consideration of the credit accommodations granted and to be granted by the CREDITOR to <b>\${borrower}</b> (the "DEBTOR"), the SURETY binds himself / herself <b>jointly and severally (solidarily)</b> with the DEBTOR for the punctual payment of all the DEBTOR's obligations to the CREDITOR, up to a maximum of <b>PESOS: \${amount_words} (PHP \${amount})</b>, plus interest, penalties, attorney's fees and costs.`,
  `This is a CONTINUING suretyship: it covers obligations now existing and those incurred hereafter, including renewals, extensions and restructurings, and remains in force until all such obligations are fully paid.`,
  `The CREDITOR may proceed directly against the SURETY without first proceeding against the DEBTOR or any collateral; the SURETY waives the benefit of excussion and notice of the DEBTOR's default, and any extension granted to the DEBTOR shall not release the SURETY.`,
  `Any action arising from this agreement shall be brought exclusively in the proper courts of ${BLANK}.`,
])}
${signatures(signature(v('surety'), 'Surety'), signature(LENDER, 'Creditor · by its Authorized Representative'))}
${WITNESSES}
${acknowledgment([v('surety'), `For ${LENDER}`])}`,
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
${p(`I, <b>\${spouse}</b>, of legal age, Filipino, legally married to <b>\${borrower}</b>, with residence at ${BLANK}, do hereby state that:`)}
${numbered([
  `My spouse, <b>\${borrower}</b>, has applied for and been granted a loan of <b>PESOS: \${amount_words} (PHP \${amount})</b> by <b>${LENDER}</b>.`,
  `As required by the Family Code of the Philippines for the encumbrance of our community / conjugal property, I hereby give my full and unconditional consent to the said loan and to the mortgage, assignment or other security given for it, including its renewals and extensions.`,
  `I have read and understood the loan documents, and I bind myself to their terms insofar as our community / conjugal property is concerned.`,
])}
${p('IN WITNESS WHEREOF, I have signed this instrument on \${date} at ' + BLANK + ', Philippines.')}
${signatures(signature(v('spouse'), 'Spouse'), signature(v('borrower'), 'Borrower · Conforme'))}
${WITNESSES}
${acknowledgment([v('spouse'), v('borrower')])}`,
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
    body: `${p(`I, ${BLANK}, of legal age, Filipino, the duly elected and incumbent Corporate Secretary of <b>\${corporation}</b> (the "CORPORATION"), a corporation duly organized and existing under the laws of the Philippines, with principal office at ${BLANK}, under oath, hereby certify that:`)}
${p(`At the meeting of the Board of Directors of the CORPORATION held on <b>\${date}</b>, at which a quorum was present and acting throughout, the following resolutions were unanimously approved and adopted:`)}
${p(`"<b>RESOLVED</b>, as it is hereby resolved, that the CORPORATION borrow from <b>${LENDER}</b> the amount of <b>PESOS: \${amount_words} (PHP \${amount})</b>, under such terms and conditions as may be agreed upon;`)}
${p(`<b>RESOLVED FURTHER</b>, that <b>\${signatory}</b>, ${BLANK} (position), be, as he / she is hereby, authorized to negotiate, sign, execute and deliver, for and on behalf of the CORPORATION, the promissory note, mortgage and all other documents required for the loan, and to do all acts necessary to carry out these resolutions;`)}
${p(`<b>RESOLVED FINALLY</b>, that these resolutions shall remain in force until revoked in writing and the revocation received by ${LENDER}."`)}
${p('The foregoing resolutions have not been amended or revoked and are in full force and effect.')}
${p(`IN WITNESS WHEREOF, I have signed this certificate on ____________ at ${BLANK}, Philippines.`)}
${signatures('<td style="width:50%;"></td>', signature('&nbsp;', 'Corporate Secretary'))}
${jurat('the Corporate Secretary')}`,
  },
};

/** The Approval Letter (Reviews and Approval) — PGFC's own format (NEXUS Approval Letter,
 * 2026-12-04): the letterhead, the client, the terms table auto-populated from the Credit Approval
 * (Facility, Final Recommended Amount, Term, the legal documents) and the Appraisal Reports (each
 * TCT's registered owner, location, lot area), the conditions for all loan facilities. Not
 * generated in a modal: its fields are put together by approvalLetterFields
 * (reviews-approval/approval-letter.ts) and it is downloaded (PDF / DOCX) for the call with the
 * client. The closing (2026-12-10): "Sincerely yours," with the President's signature (a sample
 * image for now) on the left, the client's Conforme on the right, then the system's
 * electronically-generated disclaimer. Legal can edit the Account Name, Address and Terms and
 * Conditions (Reviews and Approval → Legal View). */
const LETTER_SIGNATORY = { name: 'Rico M. De La Cruz', position: 'President', signature: '/assets/signatures/president-signature-sample.svg' };
const LETTER_CLOSING = `<p style="margin:28px 0 0;">Sincerely yours,</p>
<table style="width:100%;border-collapse:collapse;margin-top:12px;"><tr>
<td style="width:50%;vertical-align:top;padding:0;"><img src="${LETTER_SIGNATORY.signature}" alt="Signature" style="height:56px;width:180px;display:block;" /><div style="font-weight:bold;margin-top:6px;">${LETTER_SIGNATORY.name}</div><div>${LETTER_SIGNATORY.position}</div></td>
<td style="width:50%;vertical-align:top;padding:0;"><div>Conforme:</div><div style="font-weight:bold;margin-top:44px;">${v('borrower')}</div><div>Owner</div></td>
</tr></table>
<p style="margin:36px 0 0;font-size:8pt;font-style:italic;text-align:center;">***This is an electronically generated document from the Loan Management System of PGFinance, the authenticity of which can be verified through any of the official contact details of PGFinance. If you are not the intended recipient kindly return to the source immediately. Any unauthorized disclosure to any third person shall be dealt with by law.***</p>`;
const LETTER_CELL = 'border:1px solid #111;padding:3px 8px;vertical-align:top;';
const letterRow = (label: string, value: string) =>
  `<tr><td style="${LETTER_CELL}width:24%;font-weight:bold;">${label}</td><td style="${LETTER_CELL}">${value}</td></tr>`;
const APPROVAL_LETTER: LegalTemplate = {
  key: 'approval-letter',
  title: 'Loan Approval Letter',
  letter: true,
  fields: [
    f('date', 'Date', 'date'),
    f('borrower', 'Account Name / Business Name', 'borrower'),
    f('address', 'Address / Business Address', 'address', { span: 12 }),
    f('facility', 'Facility'),
    f('amount', 'Amount'),
    f('term', 'Term'),
    f('security', 'Security', undefined, { span: 12, kind: 'html' }),
    f('legal_documents', 'Terms and Conditions', undefined, { span: 12 }),
  ],
  body: `<table style="width:100%;border-collapse:collapse;margin:0 0 28px;"><tr><td style="vertical-align:top;"><img src="/logo/logo-full.png" alt="PG Finance" style="height:40px;" /></td><td style="text-align:right;font-size:10pt;line-height:1.35;">8th Floor, The Currency Tower F. Ortigas<br/>corner Dona Julia Vargas Avenue<br/>Ortigas Center, San Antonio<br/>Pasig City 1605</td></tr></table>
<p style="margin:0 0 20px;">\${date}</p>
<p style="margin:0 0 20px;"><b>\${borrower}</b><br/><b>\${address}</b></p>
<p style="margin:0 0 6px;"><b>Sir/Madam:</b></p>
<p style="margin:0 0 6px;">Congratulations! Your application for loan facility with PRIME GLOBAL FINANCE CORPORATION (PGFC) has been approved.</p>
<p style="margin:0 0 6px;">Said loan is covered by the following TERMS &amp; CONDITIONS, to wit:</p>
<table style="width:100%;border-collapse:collapse;margin:0 0 18px;font-size:11pt;">
${letterRow('Facility', v('facility'))}
${letterRow('Amount', v('amount'))}
${letterRow('Term', v('term'))}
${letterRow('Interest Rate', 'Prevailing interest rate (PGFC reserves the right to re-price the interest on a yearly basis).')}
${letterRow('Principal repayment', 'Monthly Principal and Interest payment (5 yrs computation)')}
${letterRow('Security', v('security'))}
${letterRow('TERMS AND CONDITIONS', `<span style="font-size:8.5pt;">LEGAL DOCUMENTS WILL PROVIDE.</span> ${v('legal_documents')}`)}
</table>
<p style="margin:0 0 6px;"><b>CONDITIONS FOR ALL LOAN FACILITIES</b></p>
<p style="margin:0 0 6px;">&bull; Loans will be evidenced by a duly signed Promissory Note &amp; Disclosure Statement.</p>
<p style="margin:0 0 6px;text-align:justify;">&bull; In the event that the Loan is not paid on maturity date or if any installment or interest payable under this Loan is not paid when due, the undersigned without need of demand, the same being waived herein, shall pay PGFC a penalty equivalent to 5% per month of the amount due and unpaid computed from the date due until fully paid, in addition to interest and other charges.</p>
<p style="margin:0 0 6px;">&bull; PGFC reserves the option to decline any additional loan or renewal as it deems necessary to exercise prudence.</p>
<p style="margin:0 0 6px;">&bull; Subject to availability of funds.</p>
<p style="margin:0 0 20px;">You have 60 days upon receipt of this letter to comply with our requirements and avail of the facility; otherwise you will have to apply again.</p>
<p style="margin:0 0 20px;">Should you agree to the above-mentioned TERMS &amp; CONDITIONS, please sign on the CONFORME space provided. If you have further inquiries, you may call ${LETTER_CONTACT}.</p>
<p style="margin:0 0 12px;">Again CONGRATULATIONS, and may we continue this mutually beneficial business relation.</p>
${LETTER_CLOSING}`,
};

/** Every template the shared generator knows — the legal documents and the Approval Letter. */
export const DOCUMENT_TEMPLATES: Record<GeneratedDocKey, LegalTemplate> = { ...LEGAL_TEMPLATES, 'approval-letter': APPROVAL_LETTER };

// ----------------------------------------------------------------------
// Uploaded templates (Legal Document Management, 2026-12-04). The store (legal-template-store.ts)
// hands them over here so this file stays free of imports: `active` — the template each document is
// generated from now; `pinned` — every version by `id@version`, so a document keeps the template it
// was generated from. Without an uploaded one, a document uses its sample above.

/** The field a document's fields carry its template in: `id@version`, or 'sample'. */
export const TEMPLATE_PIN = '__template';

let activeTemplates: Partial<Record<GeneratedDocKey, LegalTemplate>> = {};
let pinnedTemplates: Record<string, LegalTemplate> = {};

export function setManagedTemplates(active: Partial<Record<GeneratedDocKey, LegalTemplate>>, pinned: Record<string, LegalTemplate>) {
  activeTemplates = active;
  pinnedTemplates = pinned;
}

/** The template a document renders with: the one its fields name, else the active upload, else the
 * sample. A document's fields without a pin (made before uploads existed) keep the sample. */
export function templateFor(key: GeneratedDocKey, fields?: Record<string, string>): LegalTemplate {
  const pin = fields?.[TEMPLATE_PIN];
  if (pin && pin !== 'sample') return pinnedTemplates[pin] ?? activeTemplates[key] ?? DOCUMENT_TEMPLATES[key];
  if (pin === 'sample' || fields) return DOCUMENT_TEMPLATES[key];
  return activeTemplates[key] ?? DOCUMENT_TEMPLATES[key];
}

/** The people who may sign for the lender — a signatory field picks one.
 * SAMPLE names: to be replaced with PGFC's authorized signatories (Board-approved). */
export const LEGAL_SIGNATORIES: { name: string; position: string }[] = [
  { name: 'Juan Dela Cruz', position: 'President' },
  { name: 'Maria Santos-Reyes', position: 'Chief Operating Officer' },
  { name: 'Jose Ramirez', position: 'Head, Legal Department' },
];

/** The template's fields, prefilled from the application where it says so, with the template it
 * will be generated from (TEMPLATE_PIN). */
export function prefillFields(key: GeneratedDocKey, context: LegalContext): Record<string, string> {
  const template = templateFor(key);
  return {
    ...Object.fromEntries(template.fields.map((field) => [field.key, field.from ? context[field.from] ?? '' : field.initial ?? ''])),
    [TEMPLATE_PIN]: template.source ?? 'sample',
  };
}

export const escapeHtml = (value: string) =>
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
/** 1250 → "ONE THOUSAND TWO HUNDRED FIFTY" (a whole number in words). */
export function numberInWords(value: number): string {
  const scales = ['', 'THOUSAND', 'MILLION', 'BILLION'];
  const parts: string[] = [];
  let rest = Math.floor(value);
  for (let at = 0; rest > 0 && at < scales.length; at += 1) {
    const chunk = rest % 1000;
    if (chunk) parts.unshift(`${under1000(chunk)}${scales[at] ? ` ${scales[at]}` : ''}`);
    rest = Math.floor(rest / 1000);
  }
  return parts.join(' ') || 'ZERO';
}
/** 150000.5 → "ONE HUNDRED FIFTY THOUSAND AND 50/100" (the peso amount in words on the documents). */
export function amountInWords(value: number): string {
  const pesos = Math.floor(value);
  const centavos = Math.round((value - pesos) * 100);
  return `${numberInWords(pesos)} AND ${String(centavos).padStart(2, '0')}/100`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ordinal = (day: number) => {
  const tens = day % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[day % 10] ?? 'th';
  return `${day}${suffix}`;
};
/** A date's forms: 2026-11-30 → day "30th", month_year "November 2026", words "30th day of November 2026". */
export function dateForms(value: string): { day: string; month_year: string; words: string } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const [, year, month, day] = match;
  const monthName = MONTHS[Number(month) - 1];
  if (!monthName) return null;
  const dayText = ordinal(Number(day));
  return { day: dayText, month_year: `${monthName} ${year}`, words: `${dayText} day of ${monthName} ${year}` };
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

/** The automatic forms of the template's own fields: `_words` of an amount / number / date, `_day`
 * and `_month_year` of a date, `_position` of a signatory. */
export function automaticFields(fields: LegalTemplateField[], values: Record<string, string>): Record<string, string> {
  const forms: Record<string, string> = {};
  fields.forEach(({ key, kind }) => {
    const value = values[key]?.trim();
    if (!value) return;
    if (kind === 'money') {
      const amount = toNumber(value);
      if (amount !== null) forms[`${key}_words`] = amountInWords(amount);
    } else if (kind === 'number') {
      const amount = toNumber(value);
      if (amount !== null) forms[`${key}_words`] = numberInWords(amount);
    } else if (kind === 'date') {
      const date = dateForms(value);
      if (date) Object.assign(forms, { [`${key}_day`]: date.day, [`${key}_month_year`]: date.month_year, [`${key}_words`]: date.words });
    } else if (kind === 'signatory') {
      const signatory = LEGAL_SIGNATORIES.find((person) => person.name === value);
      if (signatory) forms[`${key}_position`] = signatory.position;
    }
  });
  return forms;
}

/** Image values: a JSON list of image data URLs (or one data URL). */
export function imageList(value: string | undefined): string[] {
  if (!value?.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return (Array.isArray(parsed) ? parsed : [parsed]).filter((item): item is string => typeof item === 'string');
  } catch {
    return [value];
  }
}
const SAFE_IMAGE = /^data:image\/(png|jpe?g|gif|webp|bmp);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_CM = 22;
function renderImages(value: string | undefined, width?: string, height?: string): string {
  const images = imageList(value).filter((src) => SAFE_IMAGE.test(src)).slice(0, 10);
  if (!images.length) return '__________';
  const w = Math.min(Number(width ?? 15) || 15, MAX_IMAGE_CM);
  const h = height ? Math.min(Number(height) || 0, MAX_IMAGE_CM) : 0;
  const size = h ? `width:${w}cm;height:${h}cm;object-fit:contain;` : `width:${w}cm;height:auto;max-height:${MAX_IMAGE_CM}cm;`;
  return images.map((src) => `<img src="${src}" alt="" style="display:block;${size}margin:6px 0;" />`).join('');
}

/** A placeholder in a body: `${name}`, `${name:15cm}`, `${name:15cm:10cm}` (images). */
export const PLACEHOLDER_PATTERN = /\$\{([A-Za-z][\w.]*)(?::(\d+(?:\.\d+)?)cm)?(?::(\d+(?:\.\d+)?)cm)?\}/g;

/** The template's body with the fields put in (escaped); a blank field reads as a line to fill. */
export function renderTemplate(key: GeneratedDocKey, fields: Record<string, string>): string {
  const template = templateFor(key, fields);
  const kinds = new Map(template.fields.map((field) => [field.key, field.kind ?? 'text']));
  const derived = { ...derivedFields(fields), ...automaticFields(template.fields, fields) };
  // A money field reads 150,000.00; anything else as typed (line breaks kept); the worked-out
  // figures as they are.
  const show = (name: string, value: string) => {
    const amount = Number(value.replace(/,/g, ''));
    if (kinds.get(name) === 'money' && Number.isFinite(amount)) return money(amount);
    return value;
  };
  return template.body.replace(PLACEHOLDER_PATTERN, (_, name: string, width?: string, height?: string) => {
    if (kinds.get(name) === 'image') return renderImages(fields[name], width, height);
    if (fields[name]?.trim()) {
      return kinds.get(name) === 'html' ? fields[name].trim() : escapeHtml(show(name, fields[name].trim())).replace(/\n/g, '<br/>');
    }
    if (derived[name]) return escapeHtml(derived[name]);
    return '__________';
  });
}
