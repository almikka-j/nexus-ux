'use client';

import type { ReactNode } from 'react';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  AdminNotice,
  StatusBadge,
  adminCardSx,
  adminPageSx,
  adminFieldSx,
  AdminEntryCard,
  AdminSectionNav,
  adminTypographySx,
  AdminLabeledField,
  AdminAddEntryButton,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { LOAN_FACILITY_OPTIONS } from '../call-report/call-report-types';
import { useApplicationProfileStatus } from './use-application-profile-status';
import { PROFILE_TABS, SAMPLE_BRANCH_OPTIONS, SAMPLE_INDUSTRY_OPTIONS } from './application-profile';

import type { ProfileTab, ApplicationProfile } from './application-profile';

// ----------------------------------------------------------------------
// Application Profile page (docs/250-application-profile.md), in the same
// layout as the process pages: header, the Application Details card, a
// summary of what's still needed before Credit Scoring, then the Sections
// nav beside one card per section. The handling officer completes it as the
// application moves along. ?tab=<section> scrolls to that section
// (the Complete › links).
// ----------------------------------------------------------------------

const grid = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2 };
const peso = { startAdornment: <InputAdornment position="start">₱</InputAdornment> };

const sectionId = (tab: ProfileTab | 'borrower') => `profile-${tab}`;
const NAV_ITEMS = [
  { id: sectionId('borrower'), label: 'Borrower Profile' },
  ...PROFILE_TABS.map((tab) => ({ id: sectionId(tab.value), label: tab.label })),
];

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

// One section card: title, subtitle, and its status badge on the right.
function SectionCard({
  id,
  title,
  subtitle,
  badge,
  children,
}: {
  id: string;
  title: string;
  subtitle: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box id={id} sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.5} sx={{ mb: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
          <Typography sx={adminTypographySx.denseSubtitle}>{subtitle}</Typography>
        </Box>
        {badge && <Box sx={{ flexShrink: 0 }}>{badge}</Box>}
      </Stack>
      {children}
    </Box>
  );
}

function ReadOnlyField({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <AdminLabeledField label={label} helper={helper}>
      <TextField fullWidth size="small" value={value || '—'} disabled sx={adminFieldSx} />
    </AdminLabeledField>
  );
}

export function ApplicationProfileView() {
  const searchParams = useSearchParams();
  const { signUpData, application } = useRegistration();
  const { review, setApplicationProfile, setBorrowerProfile } = useAdmin();
  const status = useApplicationProfileStatus();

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
  const missingKeys = new Set(status.missing.map((item) => item.key));
  const missingIn = (tab: ProfileTab) => status.missing.filter((item) => item.tab === tab).length;
  const requiredTabs = new Set<ProfileTab>(['application-info', 'trade-references']);
  if (status.context.isBusinessLoan) {
    requiredTabs.add('business');
    requiredTabs.add('representative');
  }
  if (status.context.hasCollateral) requiredTabs.add('collateral');

  // "2 missing" (warning), "Complete" (success), or "Optional".
  const badgeFor = (tab: ProfileTab) => {
    if (!requiredTabs.has(tab)) return <StatusBadge tone="neutral" label="Optional" />;
    const count = missingIn(tab);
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
  const borrowerField = (key: keyof typeof borrower, text: string, type?: string) => (
    <AdminLabeledField label={text}>
      <TextField
        fullWidth
        size="small"
        type={type}
        value={borrower[key]}
        onChange={(event) => setBorrowerProfile({ [key]: event.target.value })}
        sx={adminFieldSx}
      />
    </AdminLabeledField>
  );

  const listEditor = (key: ListKey) => {
    const config = LISTS[key];
    const entries = profile[key] as unknown as Record<string, string>[];
    const update = (next: Record<string, string>[]) => set({ [key]: next } as Partial<ApplicationProfile>);
    return (
      <Stack spacing={1.5}>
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
            update([...entries, { id: crypto.randomUUID(), ...Object.fromEntries(config.fields.map((field) => [field.key, ''])) }])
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
  const scroll = (tab: ProfileTab) => document.getElementById(sectionId(tab))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ApplicationReviewHeader step="Application Profile" hideApplicationCard />

      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <ApplicationDetailsCard collapsible hideProfileStrip />

        {/* What is still needed before Credit Scoring. */}
        {status.missing.length ? (
          <AdminNotice tone="warning" title={`${status.percent}% complete · ${status.missing.length} needed before Credit Scoring`}>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
              {status.missing.map((item) => (
                <Button
                  key={item.key}
                  size="small"
                  onClick={() => scroll(item.tab)}
                  sx={{ minWidth: 0, px: 1, py: 0.25, borderRadius: '999px', bgcolor: 'common.white', color: '#B36A05', fontSize: 12, fontWeight: 600, textTransform: 'none' }}
                >
                  {item.label}
                </Button>
              ))}
            </Stack>
          </AdminNotice>
        ) : (
          <AdminNotice tone="success" title="Application Profile complete">
            Everything Credit Scoring needs is filled in.
          </AdminNotice>
        )}

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 220 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={NAV_ITEMS} />
          </Box>

          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <SectionCard
              id={sectionId('borrower')}
              title="Borrower Profile"
              subtitle="Kept with the borrower across applications."
              badge={<StatusBadge tone="neutral" label="Optional" />}
            >
              <Box sx={grid}>
                {borrowerField('cisNo', 'CIS No.')}
                {borrowerField('companyWebsite', 'Company Website')}
                <ReadOnlyField label="Business Type" value={fin?.businessType ?? ''} helper="From the application" />
                {borrowerField('sssUmidNo', 'Business SSS / UMID No.')}
                <ReadOnlyField label="Business TIN" value={application.personalInfo?.tinNumber ?? ''} helper="From the application" />
                <ReadOnlyField label="Discovery" value={application.personalInfo?.referralSource ?? ''} helper="From the application" />
                {borrowerField('secDtiRegNo', 'SEC / DTI Registration No.')}
                {borrowerField('secDateRegistered', 'SEC Date Registered', 'date')}
                {borrowerField('secDateExpiration', 'SEC Date Expiration', 'date')}
              </Box>
            </SectionCard>

            <SectionCard
              id={sectionId('application-info')}
              title="Application Info"
              subtitle="The loan applied for. Grey fields come from earlier steps."
              badge={badgeFor('application-info')}
            >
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
            </SectionCard>

            <SectionCard
              id={sectionId('collateral')}
              title="Offered Collateral"
              subtitle={status.context.hasCollateral ? 'Each property or asset offered as security.' : 'No collateral was offered on this application.'}
              badge={badgeFor('collateral')}
            >
              {status.context.hasCollateral ? (
                listEditor('collaterals')
              ) : (
                <Typography sx={{ fontSize: 13, color: '#98A1B3' }}>Nothing to add.</Typography>
              )}
            </SectionCard>

            <SectionCard id={sectionId('business')} title="Business" subtitle="The borrower's business." badge={badgeFor('business')}>
              <Box sx={grid}>
                <ReadOnlyField label="Business Type" value={fin?.businessType ?? ''} helper="From the application" />
                {textField('businessName', 'Business Name')}
                {textField('businessAddress', 'Business Address')}
                {textField('yearsInOperation', 'Years in Operation')}
              </Box>
            </SectionCard>

            <SectionCard
              id={sectionId('representative')}
              title="Representative"
              subtitle="Who represents the borrower or the business."
              badge={badgeFor('representative')}
            >
              <Box sx={grid}>
                {textField('representativeName', 'Name')}
                {textField('representativePosition', 'Position')}
                {textField('representativeContact', 'Contact Number')}
              </Box>
            </SectionCard>

            <SectionCard
              id={sectionId('trade-references')}
              title="Trade References"
              subtitle="Suppliers, customers or others who can vouch for the borrower. At least one is needed."
              badge={badgeFor('trade-references')}
            >
              {listEditor('tradeReferences')}
            </SectionCard>

            <SectionCard id={sectionId('loans')} title="Loans" subtitle="Existing loans with other institutions." badge={badgeFor('loans')}>
              {listEditor('loans')}
            </SectionCard>

            <SectionCard id={sectionId('deposits')} title="Deposits" subtitle="Bank accounts and deposits." badge={badgeFor('deposits')}>
              {listEditor('deposits')}
            </SectionCard>

            <SectionCard
              id={sectionId('documents')}
              title="Documents"
              subtitle="What was uploaded for this application."
              badge={<StatusBadge tone="neutral" label={`${documents.length} files`} />}
            >
              {documents.length ? (
                <Stack spacing={1}>
                  {documents.map((document) => (
                    <Stack key={document} direction="row" spacing={1} alignItems="center">
                      <Iconify icon="solar:file-text-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
                      <Typography sx={{ fontSize: 13, color: '#3B4256' }}>{document}</Typography>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Typography sx={{ fontSize: 13, color: '#98A1B3' }}>No documents uploaded yet.</Typography>
              )}
            </SectionCard>

            <SectionCard
              id={sectionId('promissory-notes')}
              title="Promissory Notes"
              subtitle="Added once the loan is released."
              badge={<StatusBadge tone="neutral" label="After release" />}
            >
              <Typography sx={{ fontSize: 13, color: '#98A1B3' }}>No promissory notes yet.</Typography>
            </SectionCard>
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
