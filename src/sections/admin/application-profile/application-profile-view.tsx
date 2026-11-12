'use client';

import type { ReactNode } from 'react';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';
import InputAdornment from '@mui/material/InputAdornment';

import { paths } from 'src/routes/paths';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { getLoanNumber } from 'src/utils/get-loan-number';
import {
  AdminTabs,
  StatusBadge,
  adminCardSx,
  adminPageSx,
  adminFieldSx,
  AdminEntryCard,
  adminTypographySx,
  AdminLabeledField,
  AdminAddEntryButton,
} from 'src/components/admin-ui';

import { buildApplicationHistory } from '../application-history';
import { LOAN_FACILITY_OPTIONS } from '../call-report/call-report-types';
import { useApplicationProfileStatus } from './use-application-profile-status';
import { PROFILE_TABS, SAMPLE_BRANCH_OPTIONS, SAMPLE_INDUSTRY_OPTIONS } from './application-profile';

import type { ProfileTab, ApplicationProfile } from './application-profile';

// ----------------------------------------------------------------------
// Application Profile page (docs/250-application-profile.md), laid out like
// the staging app: the Borrower Profile on top, the borrower's applications
// on the left, the selected application's profile on the right in tabs.
// The handling officer completes it as the application moves along; it is
// required before Credit Scoring. ?tab= opens a tab (Complete Profile).
// ----------------------------------------------------------------------

const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2 };
const peso = { startAdornment: <InputAdornment position="start">₱</InputAdornment> };

type ListKey = 'collaterals' | 'tradeReferences' | 'loans' | 'deposits';
type ListField = { key: string; label: string; money?: boolean };

const LISTS: Record<ListKey, { entry: string; fields: ListField[] }> = {
  collaterals: {
    entry: 'Collateral',
    fields: [
      { key: 'type', label: 'Collateral Type' },
      { key: 'refNo', label: 'TCT No. / Ref. No.' },
      { key: 'marketValue', label: 'Market Value', money: true },
      { key: 'location', label: 'Location' },
    ],
  },
  tradeReferences: {
    entry: 'Trade Reference',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'relationship', label: 'Relationship' },
      { key: 'contactNumber', label: 'Contact Number' },
    ],
  },
  loans: {
    entry: 'Loan',
    fields: [
      { key: 'institution', label: 'Institution' },
      { key: 'amount', label: 'Loan Amount', money: true },
      { key: 'balance', label: 'Outstanding Balance', money: true },
      { key: 'status', label: 'Status' },
    ],
  },
  deposits: {
    entry: 'Deposit',
    fields: [
      { key: 'bank', label: 'Bank' },
      { key: 'accountType', label: 'Account Type' },
      { key: 'balance', label: 'Balance', money: true },
    ],
  },
};

function ReadOnlyField({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <AdminLabeledField label={label} helper={helper}>
      <TextField fullWidth size="small" value={value || '—'} disabled sx={adminFieldSx} />
    </AdminLabeledField>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <Stack alignItems="center" spacing={1} sx={{ py: 5, color: '#98A1B3' }}>
      <Iconify icon={icon} width={32} />
      <Typography sx={{ fontSize: 13 }}>{text}</Typography>
    </Stack>
  );
}

export function ApplicationProfileView() {
  const searchParams = useSearchParams();
  const { signUpData, application } = useRegistration();
  const { review, setApplicationProfile, setBorrowerProfile } = useAdmin();
  const status = useApplicationProfileStatus();
  const [tab, setTab] = useState<ProfileTab>(
    (PROFILE_TABS.find((item) => item.value === searchParams.get('tab'))?.value ?? 'application-info') as ProfileTab
  );

  if (!signUpData) return null;

  const profile = review.applicationProfile;
  const borrower = review.borrowerProfile;
  const fin = application.financialInfo;
  const missingKeys = new Set(status.missing.map((item) => item.key));
  const flaggedTabs = Array.from(new Set(status.missing.map((item) => item.tab)));
  const fullName = `${signUpData.firstName} ${signUpData.middleName ? `${signUpData.middleName} ` : ''}${signUpData.lastName}`;
  const applicationNo = getLoanNumber(signUpData.email);
  const appliedOn = application.submittedAt
    ? new Date(application.submittedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';
  const history = buildApplicationHistory({
    email: signUpData.email,
    current: {
      loanType: status.context.isBusinessLoan ? 'business' : 'personal',
      purpose: fin?.loanPurpose ?? '',
      amount: fin?.desiredLoanAmount ?? 0,
      appliedOn: application.submittedAt ?? null,
      stepLabel: 'In process',
    },
  });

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

  const set = (patch: Partial<ApplicationProfile>) => setApplicationProfile((current) => ({ ...current, ...patch }));
  const textField = (key: keyof ApplicationProfile, text: string, money = false) => (
    <AdminLabeledField label={label(text, key)}>
      <TextField
        fullWidth
        size="small"
        value={profile[key] as string}
        onChange={(event) => set({ [key]: event.target.value })}
        InputProps={money ? peso : undefined}
        sx={adminFieldSx}
      />
    </AdminLabeledField>
  );
  const selectField = (key: keyof ApplicationProfile, text: string, options: string[]) => (
    <AdminLabeledField label={label(text, key)} helper="Sample list — official list pending">
      <TextField
        select
        fullWidth
        size="small"
        value={profile[key] as string}
        onChange={(event) => set({ [key]: event.target.value })}
        SelectProps={{ displayEmpty: true }}
        sx={adminFieldSx}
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
    </AdminLabeledField>
  );

  const listEditor = (key: ListKey, requiredKey?: string) => {
    const config = LISTS[key];
    const entries = profile[key] as unknown as Record<string, string>[];
    const update = (next: Record<string, string>[]) => set({ [key]: next } as Partial<ApplicationProfile>);
    return (
      <Stack spacing={1.5}>
        {requiredKey && missingKeys.has(requiredKey) && (
          <Typography sx={{ fontSize: 12.5, color: '#B32C22' }}>
            * At least one {config.entry.toLowerCase()} is required before Credit Scoring.
          </Typography>
        )}
        {entries.map((entry, index) => (
          <AdminEntryCard
            key={entry.id}
            label={`${config.entry} ${index + 1}`}
            onRemove={() => update(entries.filter((item) => item.id !== entry.id))}
          >
            <Box sx={grid}>
              {config.fields.map((field) => (
                <AdminLabeledField key={field.key} label={field.label}>
                  <TextField
                    fullWidth
                    size="small"
                    value={entry[field.key] ?? ''}
                    onChange={(event) =>
                      update(entries.map((item) => (item.id === entry.id ? { ...item, [field.key]: event.target.value } : item)))
                    }
                    InputProps={field.money ? peso : undefined}
                    sx={adminFieldSx}
                  />
                </AdminLabeledField>
              ))}
            </Box>
          </AdminEntryCard>
        ))}
        <AdminAddEntryButton
          label={`Add ${config.entry}`}
          onClick={() =>
            update([
              ...entries,
              { id: crypto.randomUUID(), ...Object.fromEntries(config.fields.map((field) => [field.key, ''])) },
            ])
          }
        />
      </Stack>
    );
  };

  const documents = [
    application.personalInfo?.idFile && 'Valid ID — front',
    application.personalInfo?.idFileBack && 'Valid ID — back',
    application.selfiePhoto && 'Selfie with ID',
    fin?.businessDocument && 'Business document',
    ...review.bankStatements.map((statement) => statement.statementFileName && `Bank statement — ${statement.statementFileName}`),
  ].filter(Boolean) as string[];

  const facility = LOAN_FACILITY_OPTIONS.find((option) => option.value === review.callReport.proposedFacilityProduct)?.label ?? '';

  const tabContent: Record<ProfileTab, ReactNode> = {
    'application-info': (
      <Box sx={grid}>
        {selectField('branch', 'Branch', SAMPLE_BRANCH_OPTIONS)}
        {selectField('industryType', 'Industry Type', SAMPLE_INDUSTRY_OPTIONS)}
        <ReadOnlyField label="Loan Facility" value={facility} helper="From the Call Report" />
        <ReadOnlyField label="Desired Loan Amount" value={fin ? `₱${Number(fin.desiredLoanAmount).toLocaleString()}` : ''} helper="From the application" />
        <ReadOnlyField label="Desired Terms" value={fin ? `${fin.loanTermMonths} months` : ''} helper="From the application" />
        <ReadOnlyField label="Loan Purpose" value={fin?.loanPurpose ?? ''} helper="From the application" />
        {textField('aveSalesIncome', 'Ave. Sales Income', true)}
        {textField('otherSourceOfFunds', 'Other Source of Funds')}
      </Box>
    ),
    collateral: status.context.hasCollateral ? (
      listEditor('collaterals', 'collaterals')
    ) : (
      <EmptyState icon="solar:home-2-bold-duotone" text="No collateral offered on this application." />
    ),
    business: (
      <Box sx={grid}>
        <ReadOnlyField label="Business Type" value={fin?.businessType ?? ''} helper="From the application" />
        {textField('businessName', 'Business Name')}
        {textField('businessAddress', 'Business Address')}
        {textField('yearsInOperation', 'Years in Operation')}
      </Box>
    ),
    representative: (
      <Box sx={grid}>
        {textField('representativeName', 'Name')}
        {textField('representativePosition', 'Position')}
        {textField('representativeContact', 'Contact Number')}
      </Box>
    ),
    'trade-references': listEditor('tradeReferences', 'tradeReferences'),
    loans: listEditor('loans'),
    deposits: listEditor('deposits'),
    documents: documents.length ? (
      <Stack spacing={1}>
        {documents.map((document) => (
          <Stack key={document} direction="row" spacing={1} alignItems="center">
            <Iconify icon="solar:file-text-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
            <Typography sx={{ fontSize: 13, color: '#3B4256' }}>{document}</Typography>
          </Stack>
        ))}
      </Stack>
    ) : (
      <EmptyState icon="solar:folder-open-bold-duotone" text="No documents uploaded yet." />
    ),
    'promissory-notes': (
      <EmptyState icon="solar:document-add-bold-duotone" text="Promissory notes appear here once the loan is released." />
    ),
  };

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={2.5}>
        <Box>
          <Typography sx={adminTypographySx.pageTitle}>Application No. {applicationNo}</Typography>
          <Typography sx={{ ...adminTypographySx.pageSubtitle, mt: 0.5 }}>Borrower and application profile</Typography>
        </Box>

        {/* Borrower Profile — belongs to the borrower, across applications. */}
        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>{fullName}</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>Borrower Profile</Typography>
          <Box sx={grid}>
            <AdminLabeledField label="CIS No.">
              <TextField fullWidth size="small" value={borrower.cisNo} onChange={(event) => setBorrowerProfile({ cisNo: event.target.value })} sx={adminFieldSx} />
            </AdminLabeledField>
            <AdminLabeledField label="Company Website">
              <TextField fullWidth size="small" value={borrower.companyWebsite} onChange={(event) => setBorrowerProfile({ companyWebsite: event.target.value })} sx={adminFieldSx} />
            </AdminLabeledField>
            <ReadOnlyField label="Business Type" value={fin?.businessType ?? ''} helper="From the application" />
            <AdminLabeledField label="Business SSS / UMID No.">
              <TextField fullWidth size="small" value={borrower.sssUmidNo} onChange={(event) => setBorrowerProfile({ sssUmidNo: event.target.value })} sx={adminFieldSx} />
            </AdminLabeledField>
            <ReadOnlyField label="Business TIN" value={application.personalInfo?.tinNumber ?? ''} helper="From the application" />
            <ReadOnlyField label="Discovery" value={application.personalInfo?.referralSource ?? ''} helper="From the application" />
            <AdminLabeledField label="SEC / DTI Registration No.">
              <TextField fullWidth size="small" value={borrower.secDtiRegNo} onChange={(event) => setBorrowerProfile({ secDtiRegNo: event.target.value })} sx={adminFieldSx} />
            </AdminLabeledField>
            <AdminLabeledField label="SEC Date Registered">
              <TextField fullWidth size="small" type="date" value={borrower.secDateRegistered} onChange={(event) => setBorrowerProfile({ secDateRegistered: event.target.value })} sx={adminFieldSx} />
            </AdminLabeledField>
            <AdminLabeledField label="SEC Date Expiration">
              <TextField fullWidth size="small" type="date" value={borrower.secDateExpiration} onChange={(event) => setBorrowerProfile({ secDateExpiration: event.target.value })} sx={adminFieldSx} />
            </AdminLabeledField>
          </Box>
        </Box>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          {/* The borrower's applications; only the current one has a profile here. */}
          <Box sx={{ ...adminCardSx, width: { xs: 1, md: 300 }, flexShrink: 0, p: 1.5 }}>
            <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#8891A6', px: 1, pb: 1 }}>
              Applications
            </Typography>
            <Stack spacing={0.75}>
              {history.map((entry) => (
                <Box
                  key={entry.applicationNumber}
                  sx={{
                    p: 1.5,
                    borderRadius: '10px',
                    bgcolor: entry.isCurrent ? '#F5F7FF' : 'transparent',
                    borderLeft: `3px solid ${entry.isCurrent ? '#1C2A6E' : 'transparent'}`,
                  }}
                >
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{entry.applicationNumber}</Typography>
                  <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
                    Applied {entry.appliedOn ? new Date(entry.appliedOn).toLocaleDateString() : '—'}
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <StatusBadge tone={entry.statusTone} label={entry.statusLabel} />
                  </Box>
                </Box>
              ))}
            </Stack>
          </Box>

          <Box sx={{ ...adminCardSx, flex: 1, minWidth: 0, width: 1 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2} sx={{ p: 2, mb: 2, borderRadius: '12px', bgcolor: '#FAFBFD', border: '1px solid #EEF0F5' }}>
              <Box>
                <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#14172A' }}>Application # {applicationNo}</Typography>
                <Typography sx={{ fontSize: 12.5, color: '#5A6273' }}>
                  Date Applied: {appliedOn} · Agent Code: {application.personalInfo?.agentCode || 'No Agent'} · Officer:{' '}
                  {application.assignedOfficer ?? '—'}
                </Typography>
              </Box>
              <Box sx={{ minWidth: 220 }}>
                <Typography sx={{ fontSize: 12.5, color: '#5A6273', mb: 0.5 }}>
                  Profile <b>{status.percent}%</b> complete
                  {status.missing.length > 0 && ` · ${status.missing.length} missing`}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={status.percent}
                  sx={{ height: 6, borderRadius: 999, bgcolor: '#EEF0F5', '& .MuiLinearProgress-bar': { bgcolor: status.percent === 100 ? '#12B76A' : '#1C2A6E' } }}
                />
              </Box>
            </Stack>

            <AdminTabs value={tab} tabs={PROFILE_TABS} onChange={setTab} flags={flaggedTabs} />
            <Box sx={{ pt: 2.5 }}>{tabContent[tab]}</Box>
          </Box>
        </Stack>

        <Box>
          <Button href={paths.admin.applicantProfile(encodeURIComponent(signUpData.email))} sx={{ color: '#5A6273', fontSize: 13 }}>
            Open the Applicant Profile
          </Button>
        </Box>
      </Stack>
    </Container>
  );
}
