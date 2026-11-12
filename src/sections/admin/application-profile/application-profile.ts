import type { ReviewStep } from 'src/auth/admin-context';

// ----------------------------------------------------------------------
// The Application Profile (docs/250-application-profile.md): the per-
// application file the handling officer completes as the application moves
// along — auto-filled from what earlier steps already know, required before
// Credit Scoring. The Borrower Profile holds what belongs to the borrower
// across applications (CIS No., registrations).
//
// Which fields are required, and at which stage they are naturally
// collected, is PROVISIONAL until Credit Policy confirms it.
// ----------------------------------------------------------------------

export type ProfileCollateral = { id: string; type: string; refNo: string; marketValue: string; location: string };
export type ProfileTradeReference = { id: string; name: string; relationship: string; contactNumber: string };
export type ProfileLoan = { id: string; institution: string; amount: string; balance: string; status: string };
export type ProfileDeposit = { id: string; bank: string; accountType: string; balance: string };

export type ApplicationProfile = {
  branch: string;
  industryType: string;
  aveSalesIncome: string;
  otherSourceOfFunds: string;
  businessName: string;
  businessAddress: string;
  yearsInOperation: string;
  representativeName: string;
  representativePosition: string;
  representativeContact: string;
  collaterals: ProfileCollateral[];
  tradeReferences: ProfileTradeReference[];
  loans: ProfileLoan[];
  deposits: ProfileDeposit[];
};

export type BorrowerProfile = {
  cisNo: string;
  companyWebsite: string;
  sssUmidNo: string;
  secDtiRegNo: string;
  secDateRegistered: string;
  secDateExpiration: string;
};

export function createApplicationProfile(): ApplicationProfile {
  return {
    branch: '',
    industryType: '',
    aveSalesIncome: '',
    otherSourceOfFunds: '',
    businessName: '',
    businessAddress: '',
    yearsInOperation: '',
    representativeName: '',
    representativePosition: '',
    representativeContact: '',
    collaterals: [],
    tradeReferences: [],
    loans: [],
    deposits: [],
  };
}

export function createBorrowerProfile(): BorrowerProfile {
  return { cisNo: '', companyWebsite: '', sssUmidNo: '', secDtiRegNo: '', secDateRegistered: '', secDateExpiration: '' };
}

/** Fills gaps in a stored profile (older sessions, added fields). */
export function hydrateApplicationProfile(stored: Partial<ApplicationProfile> | undefined): ApplicationProfile {
  const base = createApplicationProfile();
  const merged = { ...base, ...stored };
  (['collaterals', 'tradeReferences', 'loans', 'deposits'] as const).forEach((key) => {
    if (!Array.isArray(merged[key])) (merged as Record<string, unknown>)[key] = [];
  });
  return merged;
}

// Sample option lists — not the official ones (pending from Operations).
export const SAMPLE_BRANCH_OPTIONS = ['Head Office', 'Makati Branch', 'Quezon City Branch', 'Cebu Branch', 'Davao Branch'];
export const SAMPLE_INDUSTRY_OPTIONS = [
  'Wholesale and Retail Trade',
  'Manufacturing',
  'Agriculture, Forestry and Fishing',
  'Construction',
  'Transportation and Storage',
  'Accommodation and Food Services',
  'Professional Services',
  'Employed / Salaried',
  'Other',
];

export type ProfileTab =
  | 'application-info'
  | 'collateral'
  | 'business'
  | 'representative'
  | 'trade-references'
  | 'loans'
  | 'deposits'
  | 'documents'
  | 'promissory-notes';

export const PROFILE_TABS: { value: ProfileTab; label: string }[] = [
  { value: 'application-info', label: 'Application Info' },
  { value: 'collateral', label: 'Collateral' },
  { value: 'business', label: 'Business' },
  { value: 'representative', label: 'Representative' },
  { value: 'trade-references', label: 'Trade References' },
  { value: 'loans', label: 'Loans' },
  { value: 'deposits', label: 'Deposits' },
  { value: 'documents', label: 'Documents' },
  { value: 'promissory-notes', label: 'Promissory Notes' },
];

/** What decides which fields apply. */
export type ProfileContext = { isBusinessLoan: boolean; hasCollateral: boolean };

type Requirement = {
  key: string;
  label: string;
  tab: ProfileTab;
  /** The stage where the officer naturally collects it. */
  stage: ReviewStep;
  applies: (context: ProfileContext) => boolean;
  filled: (profile: ApplicationProfile) => boolean;
};

const always = () => true;
const text = (key: keyof ApplicationProfile) => (profile: ApplicationProfile) => !!String(profile[key]).trim();

export const PROFILE_REQUIREMENTS: Requirement[] = [
  { key: 'branch', label: 'Branch', tab: 'application-info', stage: 'callReport', applies: always, filled: text('branch') },
  { key: 'industryType', label: 'Industry Type', tab: 'application-info', stage: 'callReport', applies: always, filled: text('industryType') },
  { key: 'tradeReferences', label: 'Trade Reference', tab: 'trade-references', stage: 'callReport', applies: always, filled: (p) => p.tradeReferences.some((r) => r.name.trim()) },
  { key: 'businessName', label: 'Business Name', tab: 'business', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: text('businessName') },
  { key: 'businessAddress', label: 'Business Address', tab: 'business', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: text('businessAddress') },
  { key: 'yearsInOperation', label: 'Years in Operation', tab: 'business', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: text('yearsInOperation') },
  { key: 'representativeName', label: 'Representative', tab: 'representative', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: text('representativeName') },
  { key: 'collaterals', label: 'Offered Collateral', tab: 'collateral', stage: 'requirementChecklist', applies: (c) => c.hasCollateral, filled: (p) => p.collaterals.some((c) => c.type.trim() && c.refNo.trim()) },
  { key: 'aveSalesIncome', label: 'Ave. Sales Income', tab: 'application-info', stage: 'financialEvaluation', applies: always, filled: text('aveSalesIncome') },
  { key: 'otherSourceOfFunds', label: 'Other Source of Funds', tab: 'application-info', stage: 'financialEvaluation', applies: always, filled: text('otherSourceOfFunds') },
];

export type ProfileMissing = { key: string; label: string; tab: ProfileTab; stage: ReviewStep };

export function profileCompleteness(profile: ApplicationProfile, context: ProfileContext) {
  const required = PROFILE_REQUIREMENTS.filter((requirement) => requirement.applies(context));
  const missing: ProfileMissing[] = required
    .filter((requirement) => !requirement.filled(profile))
    .map(({ key, label, tab, stage }) => ({ key, label, tab, stage }));
  const total = required.length;
  const done = total - missing.length;
  return { total, done, percent: total ? Math.round((done / total) * 100) : 100, missing };
}

// ----------------------------------------------------------------------
// Sample data — filled when the profile is first opened empty (and by Fill
// with Sample Data), matching the sample application: what the
// application already says (income, city, loan type, collateral) decides
// the values, so a personal / no-collateral application gets no business,
// representative or collateral rows. Demo content only.

export type SampleProfileSource = {
  monthlyIncome: number;
  city: string;
  isBusinessLoan: boolean;
  hasCollateral: boolean;
  businessType?: string;
};

export function buildSampleApplicationProfile(source: SampleProfileSource): ApplicationProfile {
  const branch = SAMPLE_BRANCH_OPTIONS.find((option) => option.startsWith(source.city)) ?? 'Head Office';
  return {
    ...createApplicationProfile(),
    branch,
    industryType: source.isBusinessLoan ? 'Wholesale and Retail Trade' : 'Employed / Salaried',
    aveSalesIncome: String(source.monthlyIncome || 45000),
    otherSourceOfFunds: 'Rental income from a family-owned unit',
    ...(source.isBusinessLoan
      ? {
          businessName: 'Santos General Merchandise',
          businessAddress: `12 Rizal Street, ${source.city || 'Makati'}`,
          yearsInOperation: '6',
          representativeName: 'Marco Santos',
          representativePosition: 'Co-owner',
          representativeContact: '+63 917 555 0199',
        }
      : {}),
    collaterals: source.hasCollateral
      ? [{ id: 'sample-collateral-1', type: 'Real Estate', refNo: 'TCT No. 123456', marketValue: '1200000', location: source.city || 'Makati' }]
      : [],
    tradeReferences: [
      { id: 'sample-ref-1', name: 'Juan Dela Cruz', relationship: 'Employer — HR Manager', contactNumber: '+63 917 555 0123' },
      { id: 'sample-ref-2', name: 'ABC Hardware Supply', relationship: 'Supplier', contactNumber: '(02) 8555 0147' },
    ],
    loans: [{ id: 'sample-loan-1', institution: 'BDO Unibank', amount: '200000', balance: '48000', status: 'Current' }],
    deposits: [{ id: 'sample-deposit-1', bank: 'BPI', accountType: 'Savings', balance: '85000' }],
  };
}

export function buildSampleBorrowerProfile(isBusinessLoan: boolean): BorrowerProfile {
  return {
    cisNo: '01-00004512',
    companyWebsite: '',
    // A personal borrower's own SSS / GSIS / UMID No.; a business's SSS No.
    sssUmidNo: '34-5678901-2',
    secDtiRegNo: isBusinessLoan ? 'DTI-2020-0456789' : '',
    secDateRegistered: isBusinessLoan ? '2020-03-15' : '',
    secDateExpiration: isBusinessLoan ? '2030-03-15' : '',
  };
}

/** True while nothing has been entered in the profile. */
export function isProfileEmpty(profile: ApplicationProfile) {
  return JSON.stringify(profile) === JSON.stringify(createApplicationProfile());
}
