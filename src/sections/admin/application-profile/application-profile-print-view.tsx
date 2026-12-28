'use client';

import type { ReactNode } from 'react';

import { useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import GlobalStyles from '@mui/material/GlobalStyles';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { LOAN_FACILITY_OPTIONS } from '../call-report/call-report-types';
import { useApplicationProfileStatus } from './use-application-profile-status';
import { comakerName, formatProfileDate } from './application-profile';
import { primaryNavyButtonSx } from 'src/components/admin-ui';

// ----------------------------------------------------------------------
// The downloadable Application Profile (docs/250-application-profile.md) —
// laid out like the LMS's "Consumer Application Profile" PDF: PG Finance
// letterhead, navy section bars over bordered tables, the applicant's
// name and date applied, the e-record disclaimer, then the Terms &
// Conditions page. It opens the browser's print dialog (Save as PDF); only
// the document prints, not the admin chrome. Borrower details come from the
// Borrower Profile (with its corrections); empty ones print blank.
// ----------------------------------------------------------------------

const NAVY = '#14205A';
const LINE = '#C9CDD6';

const peso = (value: string | number | undefined) =>
  value === undefined || value === '' ? '' : `₱${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

function Bar({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ bgcolor: NAVY, color: '#fff', textAlign: 'center', fontSize: 9, fontWeight: 700, py: 0.5, letterSpacing: '0.02em' }}>
      {children}
    </Box>
  );
}

// One table row of label/value pairs; a label is bold on grey.
function Row({ cells }: { cells: [string, ReactNode][] }) {
  return (
    <Box sx={{ display: 'flex', borderBottom: `1px solid ${LINE}`, '&:last-child': { borderBottom: 0 } }}>
      {cells.map(([label, value], index) => (
        <Box key={`${label}-${index}`} sx={{ display: 'flex', flex: 1, minWidth: 0 }}>
          <Box sx={{ px: 0.75, py: 0.4, bgcolor: '#F2F3F6', fontSize: 8.5, fontWeight: 700, whiteSpace: 'nowrap', borderRight: `1px solid ${LINE}` }}>
            {label}
          </Box>
          <Box sx={{ px: 0.75, py: 0.4, fontSize: 8.5, flex: 1, minWidth: 0, borderRight: index < cells.length - 1 ? `1px solid ${LINE}` : 0 }}>
            {value || ''}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

// A list as a column table (header row + one row per item).
function ListTable({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  const grid = { display: 'grid', gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` };
  return (
    <Box>
      <Box sx={{ ...grid, bgcolor: '#F2F3F6', borderBottom: `1px solid ${LINE}` }}>
        {columns.map((column) => (
          <Box key={column} sx={{ px: 0.75, py: 0.4, fontSize: 8.5, fontWeight: 700 }}>
            {column}
          </Box>
        ))}
      </Box>
      {rows.map((row, index) => (
        <Box key={index} sx={{ ...grid, borderBottom: `1px solid ${LINE}` }}>
          {row.map((value, cellIndex) => (
            <Box key={cellIndex} sx={{ px: 0.75, py: 0.4, fontSize: 8.5 }}>
              {value}
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );
}

function Letterhead() {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2.5 }}>
      <Box component="img" src="/logo/logo-full.png" alt="PG Finance" sx={{ width: 150, height: 'auto' }} />
      <Box sx={{ textAlign: 'right', borderRight: `3px solid ${NAVY}`, pr: 1.25, fontSize: 8.5, color: '#5A6273', lineHeight: 1.5 }}>
        <Box component="b" sx={{ color: '#14172A', fontSize: 9 }}>
          Prime Global Finance Corporation
        </Box>
        <br />
        8F The Currency Building J. Vargas corner, F. Ortigas Jr. Rd,
        <br />
        Pasig, 1605 Metro Manila, Philippines
        <br />
        Tel: (02) 8 810-4916 /8 878-3000
      </Box>
    </Stack>
  );
}

function Footer({ applicationNo, page }: { applicationNo: string; page: string }) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      sx={{ mt: 3, px: 2, py: 1, bgcolor: NAVY, color: '#fff', fontSize: 8.5 }}
    >
      <span>PG Finance</span>
      <span>APPLICATION NO. : {applicationNo}</span>
      <span>{page}</span>
    </Stack>
  );
}

export function ApplicationProfilePrintView() {
  const { signUpData, application } = useRegistration();
  const { review } = useAdmin();
  const status = useApplicationProfileStatus();

  // Open the print dialog once the document has rendered.
  useEffect(() => {
    if (!signUpData) return undefined;
    const timer = setTimeout(() => window.print(), 700);
    return () => clearTimeout(timer);
  }, [signUpData]);

  if (!signUpData) return null;

  const profile = review.applicationProfile;
  const borrower = review.borrowerProfile;
  const personal = application.personalInfo;
  const fin = application.financialInfo;
  const isBusiness = status.context.isBusinessLoan;
  const applicationNo = getLoanNumber(signUpData.email);
  const fullName = [signUpData.firstName, signUpData.middleName, signUpData.lastName].filter(Boolean).join(' ');
  // Corrections made on the profile win over what the application said.
  const fixed = (field: string, original: string) => borrower.overrides[field] ?? profile.overrides[field] ?? original;
  const address = fixed(
    'residential-address',
    personal ? [personal.address, personal.barangay, personal.city, personal.province, personal.zipCode].filter(Boolean).join(', ') : ''
  );
  const facility =
    LOAN_FACILITY_OPTIONS.find((option) => option.value === review.callReport.proposedFacilityProduct)?.label ??
    (isBusiness ? 'Business Loan' : 'Personal Loan');
  const dateApplied = application.submittedAt ? new Date(application.submittedAt).toLocaleString() : '';
  const comakers = review.callReport.comakerChanges.filter((comaker) => comaker.completeName.trim());
  const spouse = personal?.spouseFirstName ? `${personal.spouseFirstName} ${personal.spouseLastName ?? ''}` : 'N/A';
  const collateral = profile.collaterals.length
    ? profile.collaterals.map((item) => `${item.type} (${item.refNo})`).join('; ')
    : 'N/A';

  return (
    <>
      <GlobalStyles
        styles={{
          '@page': { size: 'A4', margin: '12mm' },
          '@media print': {
            'body *': { visibility: 'hidden' },
            '.profile-print, .profile-print *': { visibility: 'visible' },
            '.profile-print': { position: 'absolute', left: 0, top: 0, width: '100%' },
            '.profile-print-toolbar': { display: 'none' },
            '.profile-print-page': { boxShadow: 'none !important', margin: '0 !important', breakAfter: 'page' },
          },
        }}
      />

      <Box className="profile-print" sx={{ bgcolor: '#E9EBF0', py: 3, fontFamily: 'Arial, Helvetica, sans-serif', color: '#14172A' }}>
        <Stack className="profile-print-toolbar" direction="row" spacing={1.5} justifyContent="center" alignItems="center" sx={{ mb: 2 }}>
          <Typography sx={{ fontSize: 13, color: '#5A6273' }}>In the print dialog, choose “Save as PDF”.</Typography>
          <Button
            variant="contained"
            onClick={() => window.print()}
            startIcon={<Iconify icon="solar:download-minimalistic-bold-duotone" width={16} />}
            sx={{ ...primaryNavyButtonSx }}
          >
            Download PDF
          </Button>
        </Stack>

        {/* Page 1 — the application profile */}
        <Box className="profile-print-page" sx={{ width: 794, maxWidth: '100%', mx: 'auto', bgcolor: '#fff', p: 4, boxShadow: '0 2px 12px rgba(20,23,42,0.12)', mb: 3 }}>
          <Letterhead />
          <Typography sx={{ textAlign: 'center', fontSize: 14, fontWeight: 800, mb: 2 }}>
            {isBusiness ? 'APPLICATION PROFILE' : 'CONSUMER APPLICATION PROFILE'}
          </Typography>

          <Box sx={{ border: `1px solid ${LINE}` }}>
            <Bar>CLIENT DETAILS</Bar>
            <Row cells={[['Client', fullName]]} />
            <Row cells={[['Email Address', signUpData.email], ['Mobile Number', fixed('mobile-no', signUpData.mobile ? `+63 ${signUpData.mobile}` : '')], ['Landline Number', borrower.landlineNo]]} />
            <Row cells={[['Client Address', address]]} />
            <Row cells={[['Birthdate', fixed('birthday', personal?.birthday ?? '')], ['Place of Birth', borrower.birthplace], ['Civil Status', fixed('civil-status', personal?.civilStatus ?? '')], ['Citizenship', borrower.citizenship]]} />
            <Row cells={[["Mother's Maiden Name", borrower.mothersMaidenName]]} />
            <Row cells={[['TIN', fixed('tin', personal?.tinNumber ?? '')], ['Average Monthly Income', peso(fin?.monthlyIncome)]]} />
            <Row cells={[['Other Source of Fund', profile.otherSourceOfFunds], ['Industry Type', profile.industryType]]} />
            <Row cells={[['Permanent Address', borrower.permanentAddress]]} />
            <Row cells={[['Permanent Address Type', borrower.permanentAddressType], ['Permanent Address is insured', borrower.permanentAddressInsured]]} />
            <Row cells={[['Residence Address', address]]} />
            <Row cells={[['Residence Address Type', borrower.residentialAddressType], ['Residence Address is insured', borrower.residentialAddressInsured]]} />

            <Bar>LOAN DETAILS</Bar>
            <Row cells={[['Loan Type', facility], ['Desired Loan Amount', peso(fin?.desiredLoanAmount)], ['Loan Terms', fin ? `${fin.loanTermMonths} months` : '']]} />
            <Row cells={[['Loan Purpose', fin?.loanPurpose ?? ''], ['Offered Collateral', collateral]]} />

            <Bar>SPOUSE INFORMATION</Bar>
            <Row cells={[["Spouse's Name", fixed('spouse', spouse)]]} />
            <Row cells={[['Birthdate', fixed('spouse-birthday', personal?.spouseBirthday || 'N/A')], ['Place Of Birth', borrower.spouseBirthplace || 'N/A'], ['Citizenship', borrower.spouseCitizenship || 'N/A']]} />
            <Row cells={[['Email Address', borrower.spouseEmail], ['Mobile Number', borrower.spouseMobile], ['Landline Number', borrower.spouseTel]]} />
            <Row cells={[['Address', fixed('spouse-address', personal?.spouseAddress || 'N/A')]]} />
            <Row cells={[["Mother's Maiden Name", borrower.spouseMothersMaidenName || 'N/A']]} />

            <Bar>CLIENT PRESENTED ID</Bar>
            <Row cells={[['Primary ID', `${fixed('primary-id', personal?.idType ?? '')} ${fixed('primary-id-no', personal?.idNumber ?? '')}${borrower.primaryIdExpiry ? ` (exp. ${borrower.primaryIdExpiry})` : ''}`], ['Secondary ID', `${borrower.secondaryIdType} ${borrower.secondaryIdNo}${borrower.secondaryIdExpiry ? ` (exp. ${borrower.secondaryIdExpiry})` : ''}`]]} />

            {isBusiness ? (
              <>
                <Bar>BUSINESS INFORMATION</Bar>
                <Row cells={[['Business Name', profile.businessName], ['Business Type', fin?.businessType ?? ''], ['Years in Operation', profile.yearsInOperation]]} />
                <Row cells={[['Business Address', profile.businessAddress]]} />
              </>
            ) : (
              <>
                <Bar>BORROWER&apos;S WORK INFORMATION</Bar>
                <Row cells={[['Department & Job Title', profile.position], ['Employer / Business Name', profile.employerName], ['Length of Service / Operation', profile.yearsEmployed ? `${profile.yearsEmployed} years` : '']]} />
                <Row cells={[['Employer / Company Address', profile.employerAddress]]} />
                <Row cells={[['Annual Gross Income', fin ? peso(fixed('annual-gross-income', String(Number(fin.monthlyIncome) * 12))) : ''], ['Office Landline No.', profile.employerContact], ['Office E-mail', profile.officeEmail]]} />
                <Row cells={[['Employment Status', fixed('employment-status', fin?.employmentStatus ?? '')], ['Employment Type', profile.employmentType], ['Unionized?', profile.unionized]]} />
                <Row cells={[['No. of Reg. Employees', profile.regEmployees], ['No. of Contr. Employees', profile.contrEmployees]]} />

                <Bar>SPOUSE&apos;S WORK INFORMATION</Bar>
                <Row cells={[['Department & Job Title', profile.spouseJobTitle], ['Employer / Business Name', profile.spouseEmployer], ['Length of Service / Operation', profile.spouseLengthOfService ? `${profile.spouseLengthOfService} years` : '']]} />
                <Row cells={[['Employer / Company Address', profile.spouseEmployerAddress]]} />
                <Row cells={[['Annual Gross Income', profile.spouseAnnualIncome ? peso(profile.spouseAnnualIncome) : ''], ['Office Landline No.', profile.spouseOfficeLandline], ['Office E-mail', profile.spouseOfficeEmail]]} />
                <Row cells={[['Employment Status', profile.spouseEmploymentStatus], ['Employment Type', profile.spouseEmploymentType], ['Shipname (if seafarer)', profile.spouseShipName]]} />
                <Row cells={[['No. of Reg. Employees', profile.spouseRegEmployees], ['No. of Contr. Employees', profile.spouseContrEmployees], ['Unionized?', profile.spouseUnionized]]} />
              </>
            )}

            <Bar>REFERENCES</Bar>
            <ListTable
              columns={['Name', 'Relation', 'Contact']}
              // A business's trade references; a personal borrower's references (Work Info).
              rows={
                isBusiness
                  ? profile.tradeReferences.map((item) => [item.name, item.relationship, item.contactNumber])
                  : profile.references.map((item) => [item.details, item.relation, item.contact])
              }
            />

            <Bar>EXISTING LOANS</Bar>
            <ListTable
              columns={['Financial Institution', 'Loan Facility', 'Approved Amount', 'O/S Balance', 'Terms', 'Maturity', 'Collateral']}
              rows={profile.loans.map((item) => [item.institution, item.facility, peso(item.amount), peso(item.balance), item.terms ? `${item.terms} months` : '', formatProfileDate(item.maturityDate), item.collateral])}
            />

            <Bar>BANK DEPOSITS</Bar>
            <ListTable
              columns={['Bank', 'Branch', 'Account Name', 'Account Type', 'Account No.', 'Date Opened', 'Contact Person', 'Contact No.']}
              rows={profile.deposits.map((item) => [item.bank, item.branch, item.accountName, item.accountType, item.accountNumber, formatProfileDate(item.dateOpened), item.contactPerson, item.contactNumber])}
            />

            <Bar>CREDIT CARD</Bar>
            <ListTable
              columns={['Card Issuer', 'Credit Limit', 'O/S Balance', 'Expiry Date']}
              rows={profile.creditCards.map((item) => [item.issuer, peso(item.creditLimit), peso(item.balance), formatProfileDate(item.expiryDate)])}
            />

            <Bar>CO-MAKER DETAILS</Bar>
            <ListTable
              columns={['Name', 'Relationship', 'Birthdate', 'Civil Status', 'Citizenship', 'Contact', 'Occupation / Employer']}
              // Co-makers added on the profile, then the Call Report's.
              rows={[
                ...profile.comakers.map((item) => [
                  comakerName(item),
                  item.relationshipToBorrower,
                  formatProfileDate(item.birthday),
                  item.civilStatus,
                  item.citizenship,
                  item.contactNumber,
                  item.occupationEmployerName,
                ]),
                ...comakers.map((item) => [
                  item.completeName,
                  item.relationshipToBorrower,
                  formatProfileDate(item.birthday),
                  item.civilStatus,
                  item.citizenship,
                  item.contactNumber,
                  item.occupationEmployerName,
                ]),
              ]}
            />
          </Box>

          <Box sx={{ textAlign: 'center', mt: 6, fontSize: 9 }}>
            <Box component="b">{fullName}</Box>
            <br />
            Date Applied: {dateApplied}
          </Box>

          <Typography sx={{ mt: 4, fontSize: 7.5, fontStyle: 'italic', color: '#8891A6', textAlign: 'center', lineHeight: 1.5 }}>
            This Application Form is electronically generated through the Loan Management System (LMS) of PGFinance only upon the
            voluntary initiation, completion, and submission of a loan application by the borrower through the PGFinance
            application portal. The borrower’s access to and submission through the application portal are authenticated using a
            One-Time Password (OTP) sent to the mobile number and/or email address provided and registered by the borrower.
            Accordingly, the generation of this Application Form constitutes an electronic record of the borrower’s voluntary
            application for a loan and of the information and representations personally submitted by the borrower through the
            application portal. All information appearing in this Application Form is supplied by the borrower and electronically
            captured and reproduced by the LMS as submitted. The borrower is responsible for the completeness, accuracy, and
            truthfulness of such information and representations. Generation of this Application Form does not, by itself,
            constitute PGFinance’s verification, confirmation, approval, or acceptance of the information supplied or of the loan
            application.
          </Typography>

          <Footer applicationNo={applicationNo} page="Page 1 of 2" />
        </Box>

        {/* Page 2 — terms and the borrower's acceptance */}
        <Box className="profile-print-page" sx={{ width: 794, maxWidth: '100%', mx: 'auto', bgcolor: '#fff', p: 4, boxShadow: '0 2px 12px rgba(20,23,42,0.12)', fontSize: 8.5, lineHeight: 1.6 }}>
          <Letterhead />
          <Typography sx={{ textAlign: 'center', fontSize: 14, fontWeight: 800, mb: 1.5 }}>TERMS &amp; CONDITIONS</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            <li>The borrower hereby authorizes Prime Global Finance Corporation to verify personal information as may be required in relation to the grant of this credit accommodation.</li>
            <li>The borrower shall consent to the data privacy policy and below and sign thereon the consent form, otherwise, the processing of the application may not proceed.</li>
            <li>
              The borrower hereby acknowledges and authorizes:
              <Box component="ul" sx={{ pl: 2.5 }}>
                <li>the regular submission and disclosure of my basic credit data (as defined under Republic Act No. 9510 and its implementing Rules and Regulations) to the Credit Information Corporation (CIC), as well as any updates or corrections thereof;</li>
                <li>sharing of my basic credit data with other lenders authorized by the CIC and credit reporting agencies duly accredited by the CIC.</li>
              </Box>
            </li>
          </Box>

          <Typography sx={{ mt: 2, mb: 0.5, fontSize: 10, fontWeight: 800 }}>AUTHORIZATION AND UNDERTAKING</Typography>
          The undersigned undertakes and authorizes Prime Global Finance Corporation and/or any of its representative/s to do the following:
          <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
            <li>To inspect my/our residence, principal office, and/or operation facility/ies for credit process evaluation;</li>
            <li>To verify any and all information in relation to the processing of this credit application;</li>
            <li>To regularly submit and disclose my/our basic credit data (as defined under Republic Act No. 9510 and its implementing Rules and Regulations) to Credit Information Corporation (CIC) as well as any updates or corrections thereof; and to share and disclose my/our basic credit data with creditors authorized by the CIC, accredited credit reporting agencies, and government agencies;</li>
            <li>If disapproved, Prime Global Finance Corporation is under no obligation to disclose the reason/s for such;</li>
            <li>To indemnify and hold Prime Global Finance Corporation, its affiliates, officers, directors, employees, consultants, agents, and representatives harmless from any and all third-party claims, losses, liability, damages, and costs arising from any liabilities due to inaccurate representation of information indicated herein.</li>
            <li>Any other processing as may be necessary pursuant to the standards of credit evaluation pursuant to existing laws, rules and regulations.</li>
          </Box>

          <Box sx={{ textAlign: 'center', mt: 5 }}>
            <Box component="b" sx={{ fontSize: 10 }}>
              {fullName}
            </Box>
            <br />
            <Box component="span" sx={{ textDecoration: 'underline', fontWeight: 700 }}>
              {signUpData.termsAccepted
                ? `Accepted the Terms & Conditions and Data Privacy Policy at ${dateApplied}`
                : 'Terms & Conditions not yet accepted'}
            </Box>
          </Box>

          <Typography sx={{ mt: 3, fontSize: 7.5, fontStyle: 'italic', color: '#8891A6', textAlign: 'center' }}>
            *** This is an electronically generated document from the Loan Management System of PGFinance, the authenticity of which
            can be verified through any of the official contact details of PGFinance. If you are not the intended recipient kindly
            return to the source immediately. Any unauthorized disclosure to any third person shall be dealt with by law ***
          </Typography>

          <Footer applicationNo={applicationNo} page="Page 2 of 2" />
        </Box>
      </Box>
    </>
  );
}
