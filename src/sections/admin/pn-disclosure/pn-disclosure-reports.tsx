'use client';

import { useRef } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';
import {
  FieldTable,
  FieldTableRow,
  formatAdminDate,
  FieldColumnTable,
  formatSignOffDate,
  AdminSignOff,
  AdminReportSignOff,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { amountInWords } from '../legal/legal-templates';
import { longDate } from '../loan-availment/loan-availment-source';
import { DST_NOTE } from '../amortization-schedule/amortization-state';
import { money, pesoAmount } from '../amortization-schedule/amortization-figures';
import { usePnDisclosureSource } from './pn-disclosure-source';
import { approvalSignOff } from '../loan-processing/loan-processing-progress';
import {
  LENDER,
  EIR_NOTE,
  pnClauses,
  COLLATERAL_KIND_LIST,
  DISCLOSURE_CERTIFIERS,
  COLLECTION_FEE_RATE,
  PRETERMINATION_RATE,
  COLLECTION_FEE_MINIMUM,
} from './pn-disclosure-state';

// The two documents of the PN & Disclosure page (docs/260-loan-availment.md § PN & Disclosure,
// 2026-12-16) — separate reports, each with its own preview and print. The business's screenshots give
// the content; the look is the design system's report (numbered pill headers over FieldTables).

export type PnDisclosureDoc = 'promissory-note' | 'disclosure';

export const PN_DISCLOSURE_DOC_TITLE: Record<PnDisclosureDoc, string> = {
  'promissory-note': 'Promissory Note',
  disclosure: 'Disclosure Statement',
};

const paragraphSx = { fontSize: 13, color: '#14172A', lineHeight: 1.7 } as const;
const blank = (value: number) => (value ? pesoAmount(value) : '—');

// ----------------------------------------------------------------------

export function PromissoryNoteContent() {
  const { draft, amortization, purpose, signatories, disclosure } = usePnDisclosureSource();
  const { figures, account, inputs } = amortization;
  const rate = disclosure.annualRate ? `${disclosure.annualRate}% per annum` : '—';
  const clauses = pnClauses({ penaltyRate: disclosure.penaltyRate, purpose });
  const payment = disclosure.singlePayment
    ? 'Lump-sum on maturity date'
    : disclosure.count
      ? `${disclosure.count} ${inputs.paymentInterval.toLowerCase()} installments of ${pesoAmount(disclosure.installment)}, per the attached schedule`
      : '—';
  // The report layout (2026-12-17): numbered pill headers over FieldTables and the sign-off, like the
  // Processing Slip and Amortization Schedule reports. The PN's wording is kept as is.
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="I" title="Note Details" />
        <FieldTable>
          <FieldTableRow pairs={[['PN No.', account.promissoryNote], ['Payee', LENDER]]} />
          <FieldTableRow pairs={[['Borrower', account.borrower], ['Loan Purpose', purpose || '—']]} />
          <FieldTableRow pairs={[['Principal', blank(figures.principal)], ['Interest Rate', rate]]} />
          <FieldTableRow pairs={[['Amount in Words', figures.principal ? `${amountInWords(figures.principal)} PESOS` : '—']]} />
          <FieldTableRow pairs={[['Value Date', longDate(inputs.releaseDate)], ['Maturity Date', longDate(figures.maturityDate)]]} />
          <FieldTableRow pairs={[['Payment', payment]]} />
        </FieldTable>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="II" title="Promise to Pay" />
        <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid #EEF0F5' }}>
          <Typography sx={paragraphSx}>
            FOR VALUE RECEIVED, the undersigned / and unconditionally, jointly and severally promise to pay to the order of <b>{LENDER}</b> the sum of{' '}
            <b>{figures.principal ? `${amountInWords(figures.principal)} PESOS` : '________________'}</b> ({blank(figures.principal)}), Philippine Currency, with
            interest from value date hereof at the rate of <b>{rate}</b>, {disclosure.singlePayment ? 'in lump-sum on maturity date hereof' : 'in installments as set forth in the attached schedule and hereby made an integral part hereof'},
            and subject to the following terms and conditions.
          </Typography>
        </Box>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="III" title="Terms and Conditions" />
        {/* A numbered list in the same bordered box as the Promise to Pay — not a table (2026-12-17). */}
        <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid #EEF0F5' }}>
          <Box component="ol" sx={{ m: 0, pl: 3, '& > li': { ...paragraphSx, fontSize: 12.5, mb: 0.75, pl: 0.5 }, '& > li:last-of-type': { mb: 0 } }}>
            {clauses.map((clause, index) => (
              <li key={index}>
                {clause.text}
                {clause.items && (
                  <Box component="ol" type="A" sx={{ mt: 0.5, mb: 0, pl: 3, '& > li': { mb: 0.25 } }}>
                    {clause.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </Box>
                )}
              </li>
            ))}
          </Box>
        </Box>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="IV" title="Signatories" />
        {/* Laid out like the Sign-off (2026-12-17): the borrower, then each co-maker. */}
        <AdminSignOff
          entries={[
            { label: 'Borrower', name: account.borrower || '—' },
            ...signatories.map((signatory, index) => ({
              label: signatories.length > 1 ? `Co-maker ${index + 1}` : 'Co-maker',
              name: signatory.name || '—',
            })),
          ]}
        />
      </Stack>

      <AdminReportSignOff
        entries={[
          { label: 'Prepared By', name: draft.preparedBy || '—', meta: draft.startedAt ? formatSignOffDate(draft.startedAt) : undefined, pending: !draft.startedAt },
          ...approvalSignOff(draft),
        ]}
      />
    </Stack>
  );
}

// ----------------------------------------------------------------------

export function DisclosureStatementContent() {
  const { draft, amortization, collateral, disclosure: d } = usePnDisclosureSource();
  const { figures, account, inputs } = amortization;
  const chargeColumns = ['Charge', 'Not Deducted from Proceeds', 'Deducted from Proceeds'];
  const template = '1.6fr 1fr 1fr';
  const othersDetail = [
    d.otherCharges ? `Other charges ${money(d.otherCharges)}${amortization.draft.otherChargesRemarks ? ` (${amortization.draft.otherChargesRemarks})` : ''}` : '',
    d.loanBalance ? `Unpaid loans paid off ${money(d.loanBalance)}` : '',
  ].filter(Boolean).join('; ');
  // The same report layout as the Promissory Note (2026-12-23): roman-numbered pill headers over
  // FieldTables, sign-off style signatories, and the Sign-off at the end. The form's own lettering
  // (A–D) stays in the row labels.
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="I" title="Statement Details" />
        <FieldTable>
          <FieldTableRow pairs={[['Borrower', account.borrower], ['PN No.', account.promissoryNote]]} />
          <FieldTableRow pairs={[['Address', account.address]]} />
          <FieldTableRow pairs={[['Required Under', 'R.A. 3765 — Truth in Lending Act'], ['Lender', LENDER]]} />
          <FieldTableRow pairs={[['Loan Granted (A)', blank(d.loanGranted)]]} />
        </FieldTable>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="II" title="Finance Charges" />
        <FieldColumnTable
          template={template}
          columns={chargeColumns}
          rows={[
            [
              `a. Interest — ${d.annualRate}% p.a., ${inputs.computationType || '—'}, ${longDate(inputs.releaseDate)} to ${longDate(figures.maturityDate)}`,
              blank(d.interestNotDeducted),
              blank(d.interestDeducted),
            ],
            ['b. Non-Interest Charges', '—', '—'],
            ['c. Commitment Fee', '—', '—'],
            ['d. Processing Fee', '—', blank(d.processingFee)],
            ['e. Other charges incidental to the extension of credit', '—', '—'],
            [<b key="b">Total Finance Charges (B)</b>, <b key="nd">{blank(d.financeNotDeducted)}</b>, <b key="d">{blank(d.financeDeducted)}</b>],
          ]}
        />
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="III" title="Non-Finance Charges" />
        <FieldColumnTable
          template={template}
          columns={chargeColumns}
          rows={[
            [`a. Insurance Premium${inputs.insuranceType ? ` (${inputs.insuranceType})` : ''}`, '—', blank(d.insurancePremium)],
            ['b. Taxes', '—', '—'],
            ['c. Documentary Stamps', '—', blank(d.documentaryStamp)],
            ['d. Notarial Fees', '—', '—'],
            [`e. Others${othersDetail ? ` — ${othersDetail}` : ''}`, '—', blank(d.others)],
            [<b key="c">Total Non-Finance Charges (C)</b>, '—', <b key="cv">{blank(d.totalNonFinance)}</b>],
          ]}
        />
        <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{DST_NOTE} Notarial fees, when charged, are part of the schedule’s Other Charges.</Typography>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="IV" title="Net Proceeds and Rates" />
        <FieldTable>
          <FieldTableRow pairs={[['Total Deductions (B + C)', <b key="d">{`${blank(d.totalDeductions)} (D)`}</b>], ['Net Proceeds (A − D)', <b key="n">{pesoAmount(d.netProceeds)}</b>]]} />
          <FieldTableRow pairs={[['Finance Charges ÷ Amount Financed', `${d.financePercent.toFixed(2)}%`], ['Effective Interest Rate', `${d.annualRate.toFixed(2)}% p.a.`]]} />
        </FieldTable>
        <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{EIR_NOTE}</Typography>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="V" title="Schedule of Payment" />
        <FieldTable>
          {d.singlePayment ? (
            <FieldTableRow pairs={[['Single Payment Due', longDate(figures.maturityDate)], ['Amount', blank(d.totalInstallments)]]} />
          ) : (
            <FieldTableRow
              pairs={[
                ['Total Installments', blank(d.totalInstallments)],
                ['Payable In', d.count ? `${d.count} ${inputs.paymentInterval.toLowerCase()} installments of ${pesoAmount(d.installment)} each` : '—'],
              ]}
            />
          )}
        </FieldTable>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="VI" title="Collateral" />
        <FieldTable>
          <FieldTableRow
            pairs={[
              [
                'Security',
                <Stack key="c" direction="row" flexWrap="wrap" sx={{ columnGap: 3, rowGap: 0.75 }}>
                  {COLLATERAL_KIND_LIST.map((kind) => (
                    <Stack key={kind} direction="row" alignItems="center" spacing={0.75}>
                      <Iconify
                        icon={collateral[kind] ? 'solar:check-square-bold-duotone' : 'solar:stop-bold-duotone'}
                        width={18}
                        sx={{ color: collateral[kind] ? '#1C2A6E' : '#C7CCDA' }}
                      />
                      <Typography sx={{ fontSize: 13, color: collateral[kind] ? '#14172A' : '#8891A6', fontWeight: collateral[kind] ? 700 : 500 }}>{kind}</Typography>
                    </Stack>
                  ))}
                </Stack>,
              ],
            ]}
          />
        </FieldTable>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="VII" title="Additional Charges if Stipulations Are Not Met" />
        <FieldTable>
          <FieldTableRow pairs={[['Penalty Charges', `${d.penaltyRate}% per month of the amount due and unpaid`]]} />
          <FieldTableRow pairs={[['Pre-termination Fee', `${PRETERMINATION_RATE}% per annum of the outstanding principal balance`]]} />
          <FieldTableRow
            pairs={[['Attorney’s / Collection Fees', `${COLLECTION_FEE_RATE}% of the amount due, if referred to an attorney or agency for collection, minimum ₱${money(COLLECTION_FEE_MINIMUM)}`]]}
          />
        </FieldTable>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="VIII" title="Certified Correct" />
        <AdminSignOff entries={DISCLOSURE_CERTIFIERS.map((certifier) => ({ label: certifier.title, name: certifier.name, meta: LENDER }))} />
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="IX" title="Borrower’s Acknowledgment" />
        <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid #EEF0F5' }}>
          <Typography sx={paragraphSx}>
            I acknowledge receipt of a copy of this statement prior to the consummation of the credit transaction and that I understand and fully agree to the
            terms and conditions thereof.
          </Typography>
          <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 1 }}>Notice to borrower: you are entitled to a copy of this paper which you shall sign.</Typography>
        </Box>
        <AdminSignOff entries={[{ label: 'Borrower', name: account.borrower || '—' }, { label: 'Date Signed', name: '—' }]} />
      </Stack>

      <AdminReportSignOff
        entries={[
          { label: 'Prepared By', name: draft.preparedBy || '—', meta: draft.startedAt ? formatSignOffDate(draft.startedAt) : undefined, pending: !draft.startedAt },
          ...approvalSignOff(draft),
        ]}
      />
    </Stack>
  );
}

// ----------------------------------------------------------------------

/** Print one document on its own: the report's markup in a new window with the page's styles. */
function printDocument(node: HTMLElement | null, title: string) {
  if (!node) return;
  const win = window.open('', '_blank', 'width=900,height=1000');
  if (!win) return;
  // The CSS rules themselves (emotion inserts them without text in production).
  const css = Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules).map((rule) => rule.cssText).join('\n');
      } catch {
        return '';
      }
    })
    .join('\n');
  win.document.title = title;
  const style = win.document.createElement('style');
  style.textContent = `${css}\nbody{margin:24px;font-family:inherit;}@page{margin:16mm;}`;
  win.document.head.appendChild(style);
  win.document.body.innerHTML = node.outerHTML;
  win.focus();
  setTimeout(() => win.print(), 300);
}

export function PnDisclosureReportModal({ doc, onClose }: { doc: PnDisclosureDoc | null; onClose: () => void }) {
  const { draft } = usePnDisclosureSource();
  const contentRef = useRef<HTMLDivElement>(null);
  const title = doc ? PN_DISCLOSURE_DOC_TITLE[doc] : '';
  return (
    <Dialog open={!!doc} onClose={onClose} fullWidth maxWidth="md">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>{title}</Typography>
          <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: 0.25 }}>
            {draft.submittedAt ? `Submitted ${formatAdminDate(draft.submittedAt, { time: true })}` : 'Preview — not submitted yet'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Tooltip title={`Print the ${title}`}>
            <IconButton onClick={() => printDocument(contentRef.current, title)} aria-label={`Print the ${title}`} sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
              <Iconify icon="solar:printer-minimalistic-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
            </IconButton>
          </Tooltip>
          <IconButton onClick={onClose} aria-label="Close" sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
            <Iconify icon="solar:close-circle-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
          </IconButton>
        </Stack>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3 }}>
        <Box ref={contentRef}>{doc === 'promissory-note' ? <PromissoryNoteContent /> : doc === 'disclosure' ? <DisclosureStatementContent /> : null}</Box>
      </DialogContent>
    </Dialog>
  );
}
