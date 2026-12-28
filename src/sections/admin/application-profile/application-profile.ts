import type { ReviewStep } from 'src/auth/admin-context';
import { hydrateComaker, type Comaker } from '../comakers/comaker';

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

export type ProfileCollateral = {
  id: string;
  type: string;
  refNo: string;
  marketValue: string;
  /** The location as one line (composed from `locationParts`). */
  location: string;
  locationParts?: AddressParts;
};
// Same Real Estate / Chattel / Machineries labels as the Requirement Checklist's
// and the Appraiser's "Add Collateral" (COLLATERAL_TYPE_LABEL) — kept in sync manually.
export const COLLATERAL_TYPES = ['Real Estate', 'Chattel', 'Machineries'];
export type ProfileTradeReference = { id: string; name: string; relationship: string; contactNumber: string };
/** Trade References' Top Customer / Top Supplier (the staging tab, 2026-11-26). */
export type ProfileTradeContact = { id: string; company: string; contactPerson: string; designation: string; contactNumber: string; email: string };
/** A personal borrower's reference (Work Info → References). */
export type ProfileReference = { id: string; details: string; relation: string; contact: string };
// Same Direct / Agency / Self-Employed labels as the CI Report's Employment Type — kept in sync manually.
export const EMPLOYMENT_TYPES = ['Direct', 'Agency', 'Self-Employed'];
/** An existing loan — the staging app's Loans form. */
export type ProfileLoan = {
  id: string;
  institution: string;
  facility: string;
  amount: string;
  balance: string;
  /** Months. */
  terms: string;
  maturityDate: string;
  collateral: string;
};
/** A bank deposit — the staging app's Deposit form. */
export type ProfileDeposit = {
  id: string;
  bank: string;
  branch: string;
  accountName: string;
  accountType: string;
  accountNumber: string;
  dateOpened: string;
  contactPerson: string;
  contactNumber: string;
};
/** One change to a profile field — who, when, from what to what. */
export type ProfileAuditEntry = { id: string; field: string; label: string; from: string; to: string; by: string; at: string };

/** A co-maker added on the profile — the staging app's Co-Maker form (no Age: the birthdate tells it). */
// The universal co-maker (2026-12-28) — the name kept in parts (the full name is comakerName()).
export type ProfileComaker = Omit<Comaker, 'completeName'>;

/** "Mr. Jose Reyes Santos Jr." */
export function comakerName(comaker: Pick<ProfileComaker, 'prefix' | 'firstName' | 'middleName' | 'lastName' | 'suffix'>): string {
  return [comaker.prefix, comaker.firstName, comaker.middleName, comaker.lastName, comaker.suffix].map((part) => (part ?? '').trim()).filter(Boolean).join(' ');
}

/** A document added on the profile (beside the files uploaded in the steps) — name, the file, remarks. */
export type ProfileDocument = { id: string; name: string; file: string; fileName: string; uploadedAt: string; uploadedBy?: string; remarks: string };

/** A promissory note on file — the signed note uploaded (a data URL in this prototype) with remarks. */
export type ProfilePromissoryNote = { id: string; file: string; fileName: string; uploadedAt: string; uploadedBy?: string; remarks: string };

/** A credit card — the staging app's Credit Card form (Card Issuer, Credit Limit, Outstanding Balance, Expiry Date). */
export type ProfileCreditCard = { id: string; issuer: string; creditLimit: string; balance: string; expiryDate: string };

export type ApplicationProfile = {
  branch: string;
  industryType: string;
  aveSalesIncome: string;
  otherSourceOfFunds: string;
  businessName: string;
  businessAddress: string;
  yearsInOperation: string;
  // Business Information (2026-11-26 — the staging Business tab; every loan type): the
  // business's own counts, apart from the employer's in Work Information.
  withActiveCheck: string;
  businessRegEmployees: string;
  businessContrEmployees: string;
  businessUnionized: string;
  businessMobile: string;
  businessTel: string;
  businessEmail: string;
  businessAddressType: string;
  businessAddressInsured: string;
  representativeName: string;
  representativePosition: string;
  representativeContact: string;
  // Representative (2026-11-26 — the staging Representative tab): details, contact, addresses.
  representativeCivilStatus: string;
  representativeBirthday: string;
  representativeBirthplace: string;
  representativeCitizenship: string;
  representativeDependents: string;
  representativeSpouseName: string;
  representativeFatherName: string;
  representativeMothersMaidenName: string;
  representativeTel: string;
  representativeEmail: string;
  representativeResidentialAddress: string;
  /** 'Yes' — the residential address is the permanent one (copied on save). */
  representativeResidentialSameAsPermanent: string;
  representativeResidentialAddressType: string;
  representativeResidentialAddressInsured: string;
  representativePermanentAddress: string;
  representativePermanentAddressType: string;
  representativePermanentAddressInsured: string;
  // Work Info — personal loans. Borrower's work (position = Department & Job
  // Title, employerContact = Office Landline No., yearsEmployed = Length of Service).
  employerName: string;
  employerAddress: string;
  employerContact: string;
  position: string;
  yearsEmployed: string;
  officeEmail: string;
  employmentType: string;
  regEmployees: string;
  contrEmployees: string;
  unionized: string;
  // Spouse's work — when the borrower has a spouse.
  spouseJobTitle: string;
  spouseEmployer: string;
  spouseEmployerAddress: string;
  spouseAnnualIncome: string;
  spouseLengthOfService: string;
  spouseOfficeLandline: string;
  spouseOfficeEmail: string;
  spouseEmploymentStatus: string;
  spouseEmploymentType: string;
  spouseShipName: string;
  spouseRegEmployees: string;
  spouseContrEmployees: string;
  spouseUnionized: string;
  references: ProfileReference[];
  collaterals: ProfileCollateral[];
  /** Business Reference (Trade References). */
  tradeReferences: ProfileTradeReference[];
  topCustomers: ProfileTradeContact[];
  topSuppliers: ProfileTradeContact[];
  loans: ProfileLoan[];
  deposits: ProfileDeposit[];
  creditCards: ProfileCreditCard[];
  /** Co-makers added on the profile (the Call Report's own co-makers are shown beside them). */
  comakers: ProfileComaker[];
  promissoryNotes: ProfilePromissoryNote[];
  /** Documents added on the profile; the steps' own uploads are listed with them. */
  addedDocuments: ProfileDocument[];
  /** Corrections to values that came from earlier steps, by field key. */
  overrides: Record<string, string>;
  /** An address's parts (street … zip), by field key; the field itself keeps the full address. */
  addressParts: Record<string, AddressParts>;
  /** Every finished change to the profile (the audit trail). */
  audit: ProfileAuditEntry[];
};

export type IdImageSlot = 'primaryFront' | 'primaryBack' | 'secondaryFront' | 'secondaryBack';
export const ID_IMAGE_SLOTS: { slot: IdImageSlot; label: string }[] = [
  { slot: 'primaryFront', label: 'Primary ID — Front' },
  { slot: 'primaryBack', label: 'Primary ID — Back' },
  { slot: 'secondaryFront', label: 'Secondary ID — Front' },
  { slot: 'secondaryBack', label: 'Secondary ID — Back' },
];

/** An address in parts, like the borrower's onboarding and the CI Report. */
export type AddressParts = { street: string; barangay: string; city: string; province: string; zip: string };
export const EMPTY_ADDRESS: AddressParts = { street: '', barangay: '', city: '', province: '', zip: '' };
/** "12 Rizal St., Barangay Poblacion, Makati, Metro Manila, 1200" — the same order as the application's address. */
/** A stored date (yyyy-mm-dd) as the tables show it: MM/DD/YYYY. Anything else is shown as is. */
export function formatProfileDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[2]}/${match[3]}/${match[1]}` : value;
}

export function composeAddress(parts: AddressParts): string {
  return [parts.street, parts.barangay, parts.city, parts.province, parts.zip].map((part) => part.trim()).filter(Boolean).join(', ');
}

// The borrower's own record — kept with the person across applications.
// Personal Info corrections live here (not on one application), so later
// applications use them; the submitted application stays as filed.
export type BorrowerProfile = {
  cisNo: string;
  // Personal information
  birthplace: string;
  citizenship: string;
  mothersMaidenName: string;
  // Contact details (landline = Tel. Number)
  landlineNo: string;
  // Addresses — residential comes from the application; permanent is added here
  residentialAddressType: string;
  residentialAddressInsured: string;
  permanentAddress: string;
  permanentAddressType: string;
  permanentAddressInsured: string;
  /** 'Yes' — the residential address is the permanent one (copied on save; 2026-11-26). */
  residentialSameAsPermanent: string;
  /** The spouse's: 'Yes' — residential = permanent (copied on save). */
  spouseResidentialSameAsPermanent: string;
  // Presented IDs — primary comes from the application
  primaryIdExpiry: string;
  secondaryIdType: string;
  secondaryIdNo: string;
  secondaryIdExpiry: string;
  // Spouse — name, birthday and address come from the application
  spouseBirthplace: string;
  spouseCitizenship: string;
  spouseMothersMaidenName: string;
  spouseMobile: string;
  spouseTel: string;
  spouseEmail: string;
  spouseResidentialAddressType: string;
  spouseResidentialAddressInsured: string;
  spousePermanentAddress: string;
  spousePermanentAddressType: string;
  spousePermanentAddressInsured: string;
  // Business borrowers
  companyWebsite: string;
  sssUmidNo: string;
  secDtiRegNo: string;
  secDateRegistered: string;
  secDateExpiration: string;
  /** Corrections to values from the application, by field key. */
  overrides: Record<string, string>;
  /** An address's parts, by field key. */
  addressParts: Record<string, AddressParts>;
  /** ID images uploaded on the profile (data URLs) — replace the application's when the ID changes. */
  idImages: Partial<Record<IdImageSlot, string>>;
  /** Every change to the borrower's details (the audit trail). */
  audit: ProfileAuditEntry[];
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
    withActiveCheck: '',
    businessRegEmployees: '',
    businessContrEmployees: '',
    businessUnionized: '',
    businessMobile: '',
    businessTel: '',
    businessEmail: '',
    businessAddressType: '',
    businessAddressInsured: '',
    representativeName: '',
    representativePosition: '',
    representativeContact: '',
    representativeCivilStatus: '',
    representativeBirthday: '',
    representativeBirthplace: '',
    representativeCitizenship: '',
    representativeDependents: '',
    representativeSpouseName: '',
    representativeFatherName: '',
    representativeMothersMaidenName: '',
    representativeTel: '',
    representativeEmail: '',
    representativeResidentialAddress: '',
    representativeResidentialSameAsPermanent: '',
    representativeResidentialAddressType: '',
    representativeResidentialAddressInsured: '',
    representativePermanentAddress: '',
    representativePermanentAddressType: '',
    representativePermanentAddressInsured: '',
    employerName: '',
    employerAddress: '',
    employerContact: '',
    position: '',
    yearsEmployed: '',
    officeEmail: '',
    employmentType: '',
    regEmployees: '',
    contrEmployees: '',
    unionized: '',
    spouseJobTitle: '',
    spouseEmployer: '',
    spouseEmployerAddress: '',
    spouseAnnualIncome: '',
    spouseLengthOfService: '',
    spouseOfficeLandline: '',
    spouseOfficeEmail: '',
    spouseEmploymentStatus: '',
    spouseEmploymentType: '',
    spouseShipName: '',
    spouseRegEmployees: '',
    spouseContrEmployees: '',
    spouseUnionized: '',
    references: [],
    collaterals: [],
    tradeReferences: [],
    topCustomers: [],
    topSuppliers: [],
    loans: [],
    deposits: [],
    creditCards: [],
    comakers: [],
    promissoryNotes: [],
    addedDocuments: [],
    overrides: {},
    addressParts: {},
    audit: [],
  };
}

export function createBorrowerProfile(): BorrowerProfile {
  return {
    cisNo: '',
    birthplace: '',
    citizenship: '',
    mothersMaidenName: '',
    landlineNo: '',
    residentialAddressType: '',
    residentialAddressInsured: '',
    permanentAddress: '',
    permanentAddressType: '',
    permanentAddressInsured: '',
    residentialSameAsPermanent: '',
    spouseResidentialSameAsPermanent: '',
    primaryIdExpiry: '',
    secondaryIdType: '',
    secondaryIdNo: '',
    secondaryIdExpiry: '',
    spouseBirthplace: '',
    spouseCitizenship: '',
    spouseMothersMaidenName: '',
    spouseMobile: '',
    spouseTel: '',
    spouseEmail: '',
    spouseResidentialAddressType: '',
    spouseResidentialAddressInsured: '',
    spousePermanentAddress: '',
    spousePermanentAddressType: '',
    spousePermanentAddressInsured: '',
    companyWebsite: '',
    sssUmidNo: '',
    secDtiRegNo: '',
    secDateRegistered: '',
    secDateExpiration: '',
    overrides: {},
    addressParts: {},
    idImages: {},
    audit: [],
  };
}

/** Fills gaps in a stored borrower profile (older sessions, added fields). */
export function hydrateBorrowerProfile(stored: Partial<BorrowerProfile> | undefined): BorrowerProfile {
  const merged = { ...createBorrowerProfile(), ...stored };
  if (!merged.overrides || typeof merged.overrides !== 'object') merged.overrides = {};
  if (!merged.addressParts || typeof merged.addressParts !== 'object') merged.addressParts = {};
  if (!merged.idImages || typeof merged.idImages !== 'object') merged.idImages = {};
  if (!Array.isArray(merged.audit)) merged.audit = [];
  return merged;
}

export const YES_NO_OPTIONS = ['Yes', 'No'];

/** Fills gaps in a stored profile (older sessions, added fields). */
export function hydrateApplicationProfile(stored: Partial<ApplicationProfile> | undefined): ApplicationProfile {
  const base = createApplicationProfile();
  const merged = { ...base, ...stored };
  if (!merged.overrides || typeof merged.overrides !== 'object') merged.overrides = {};
  if (!merged.addressParts || typeof merged.addressParts !== 'object') merged.addressParts = {};
  (['collaterals', 'tradeReferences', 'topCustomers', 'topSuppliers', 'references', 'loans', 'deposits', 'creditCards', 'comakers', 'promissoryNotes', 'addedDocuments', 'audit'] as const).forEach((key) => {
    if (!Array.isArray(merged[key])) (merged as Record<string, unknown>)[key] = [];
  });
  // Co-makers as the universal one (2026-12-28) — older ones gain the new fields (relation → relationship).
  merged.comakers = merged.comakers.map((comaker) => {
    const { completeName: _name, ...rest } = hydrateComaker(comaker);
    return rest;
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
  | 'personal-info'
  | 'work-info'
  | 'credit-cards'
  | 'co-maker'
  | 'collateral'
  | 'business'
  | 'representative'
  | 'trade-references'
  | 'loans'
  | 'deposits'
  | 'documents'
  | 'promissory-notes';

export const PROFILE_TABS: { value: ProfileTab; label: string }[] = [
  { value: 'application-info', label: 'Application Information' },
  { value: 'personal-info', label: 'Personal Information' },
  { value: 'work-info', label: 'Work Information' },
  { value: 'credit-cards', label: 'Credit Cards' },
  { value: 'co-maker', label: 'Co-Maker' },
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
  { key: 'employerName', label: 'Employer / Business Name', tab: 'work-info', stage: 'callReport', applies: (c) => !c.isBusinessLoan, filled: text('employerName') },
  { key: 'position', label: 'Department & Job Title', tab: 'work-info', stage: 'callReport', applies: (c) => !c.isBusinessLoan, filled: text('position') },
  { key: 'yearsEmployed', label: 'Length of Service / Operation', tab: 'work-info', stage: 'callReport', applies: (c) => !c.isBusinessLoan, filled: text('yearsEmployed') },
  { key: 'tradeReferences', label: 'Trade Reference', tab: 'trade-references', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: (p) => p.tradeReferences.some((r) => r.name.trim()) },
  { key: 'businessName', label: 'Business Name', tab: 'business', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: text('businessName') },
  { key: 'businessAddress', label: 'Business Address', tab: 'business', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: text('businessAddress') },
  { key: 'yearsInOperation', label: 'Years in Operation', tab: 'business', stage: 'callReport', applies: (c) => c.isBusinessLoan, filled: text('yearsInOperation') },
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
  /** Fills the Spouse's Work Information too. */
  hasSpouse?: boolean;
  /** Who the sample files were uploaded by (the assigned officer). */
  officer?: string;
};

// Sample addresses in parts (Makati is in the sample zip list).
const sampleMakati = (street: string, barangay: string): AddressParts => ({ street, barangay, city: 'Makati', province: 'Metro Manila', zip: '1200' });

export function buildSampleApplicationProfile(source: SampleProfileSource): ApplicationProfile {
  const branch = SAMPLE_BRANCH_OPTIONS.find((option) => option.startsWith(source.city)) ?? 'Head Office';
  const businessAddress = sampleMakati('12 Rizal Street', 'Barangay Poblacion');
  const representativeAddress = sampleMakati('45 Jupiter Street', 'Barangay Bel-Air');
  const employerAddress = sampleMakati('6750 Ayala Avenue', 'Barangay San Lorenzo');
  return {
    ...createApplicationProfile(),
    addressParts: { businessAddress, representativeResidentialAddress: representativeAddress, representativePermanentAddress: representativeAddress },
    branch,
    industryType: source.isBusinessLoan ? 'Wholesale and Retail Trade' : 'Employed / Salaried',
    aveSalesIncome: String(source.monthlyIncome || 45000),
    otherSourceOfFunds: 'Rental Income',
    // Business Information — every loan type (a personal borrower's own business, 2026-11-26).
    businessName: source.isBusinessLoan ? 'Santos General Merchandise' : 'Santos Online Store',
    businessAddress: composeAddress(businessAddress),
    yearsInOperation: source.isBusinessLoan ? '6' : '2',
    withActiveCheck: 'No',
    businessRegEmployees: source.isBusinessLoan ? '8' : '1',
    businessContrEmployees: source.isBusinessLoan ? '4' : '2',
    businessUnionized: 'No',
    businessMobile: '+63 917 555 0123',
    businessTel: '(02) 8555 0142',
    businessEmail: 'santos.store@example.com',
    businessAddressType: 'Own',
    businessAddressInsured: 'Yes',
    // Representative — every loan type (shown under Business Information, 2026-11-26).
    representativeName: source.isBusinessLoan ? 'Marco Santos' : 'Elena Santos',
    representativePosition: source.isBusinessLoan ? 'Co-owner' : 'Store Manager',
    representativeContact: '+63 917 555 0199',
    representativeCivilStatus: 'Married',
    representativeBirthday: '1985-04-12',
    representativeBirthplace: 'Makati City',
    representativeCitizenship: 'Filipino',
    representativeDependents: '2',
    representativeSpouseName: 'Liza Santos',
    representativeFatherName: 'Pedro Santos',
    representativeMothersMaidenName: 'Carmen Reyes',
    representativeTel: '(02) 8555 0150',
    representativeEmail: 'representative@example.com',
    representativeResidentialAddress: composeAddress(representativeAddress),
    // The sample representative lives at the permanent address — shows the checkbox ticked.
    representativeResidentialSameAsPermanent: 'Yes',
    representativeResidentialAddressType: 'Own',
    representativeResidentialAddressInsured: 'No',
    representativePermanentAddress: composeAddress(representativeAddress),
    representativePermanentAddressType: 'Own',
    representativePermanentAddressInsured: 'No',
    // One sample collateral always, so the Offered Collateral table has a row
    // to look at without typing (optional when none was offered).
    collaterals: [
      {
        id: 'sample-collateral-1',
        type: 'Real Estate',
        refNo: 'TCT-2024-00981',
        marketValue: '1200000',
        location: composeAddress(sampleMakati('Lot 5 Block 2, Mabini Street', 'Barangay Poblacion')),
        locationParts: sampleMakati('Lot 5 Block 2, Mabini Street', 'Barangay Poblacion'),
      },
    ],
    ...(source.isBusinessLoan
      ? {}
      : {
          employerName: 'Accenture Philippines',
          employerAddress: composeAddress(employerAddress),
          employerContact: '(02) 8555 0100',
          position: 'Senior Analyst',
          yearsEmployed: '5',
          officeEmail: 'msantos@example.com',
          employmentType: 'Direct',
          regEmployees: '120',
          contrEmployees: '15',
          unionized: 'No',
          ...(source.hasSpouse
            ? {
                spouseJobTitle: 'Nursing — Head Nurse',
                spouseEmployer: 'Makati Medical Center',
                spouseEmployerAddress: '2 Amorsolo Street, Legaspi Village, Makati City',
                spouseAnnualIncome: '420000',
                spouseLengthOfService: '3',
                spouseOfficeLandline: '(02) 8555 0177',
                spouseOfficeEmail: 'msantos.rn@example.com',
                spouseEmploymentStatus: 'Employed',
                spouseEmploymentType: 'Direct',
                spouseUnionized: 'No',
              }
            : {}),
          references: [
            { id: 'sample-reference-1', details: 'Ana Villanueva — Makati City', relation: 'Former Supervisor', contact: '+63 917 555 0111' },
            { id: 'sample-reference-2', details: 'Jose Ramirez — Quezon City', relation: 'Friend', contact: '+63 918 555 0122' },
          ],
        }),
    // Trade References — every loan type (2026-11-26): Top Customer, Top Supplier, Business Reference.
    topCustomers: [
      { id: 'sample-customer-1', company: 'PLDT', contactPerson: 'Rosa Mendoza', designation: 'Purchasing Officer', contactNumber: '(02) 8555 0161', email: 'rmendoza@example.com' },
    ],
    topSuppliers: [
      { id: 'sample-supplier-1', company: 'Multi Seal Plastic', contactPerson: 'Daniel Tan', designation: 'Sales Manager', contactNumber: '(02) 8555 0172', email: 'dtan@example.com' },
    ],
    tradeReferences: [
      { id: 'sample-ref-1', name: 'ABC Hardware Supply', relationship: 'Supplier', contactNumber: '(02) 8555 0147' },
      { id: 'sample-ref-2', name: 'Juan Dela Cruz', relationship: 'Customer', contactNumber: '+63 917 555 0123' },
    ],
    // A signed promissory note on file — the app's sample PDF, uploaded a day ago.
    promissoryNotes: [
      {
        id: 'sample-promissory-1',
        file: '/assets/documents/sample-local-pdf.pdf',
        fileName: 'promissory-note-signed.pdf',
        uploadedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        uploadedBy: source.officer,
        remarks: 'Signed by the borrower at the branch; original kept in the vault.',
      },
    ],
    comakers: [
      {
        id: 'sample-comaker-1',
        prefix: 'Mr.',
        firstName: 'Jose',
        middleName: 'Reyes',
        lastName: 'Santos',
        suffix: '',
        birthday: '1988-04-10',
        birthplace: 'Makati City',
        relationshipToBorrower: 'Brother',
        civilStatus: 'Married',
        citizenship: 'Filipino',
        contactNumber: '09171112222',
        monthlyIncome: '52000',
        completeAddress: '45 Mabini Street, Brgy. Poblacion, Makati City, Metro Manila',
        occupationEmployerName: 'Santos Hardware',
        yearsInEmploymentBusiness: '6',
        primaryIdTypeAndNumber: 'UMID — 0222-3344556-7',
        secondaryIdTypeAndNumber: 'Passport — P1234567A',
        remarks: '',
      },
    ],
    creditCards: [{ id: 'sample-card-1', issuer: 'BPI (Bank of the Philippine Islands)', creditLimit: '100000', balance: '12500', expiryDate: '2028-09-30' }],
    loans: [
      {
        id: 'sample-loan-1',
        institution: 'BDO Unibank',
        facility: 'Auto Loan',
        amount: '200000',
        balance: '48000',
        terms: '36',
        maturityDate: '2027-06-15',
        collateral: 'Vehicle',
      },
    ],
    deposits: [
      {
        id: 'sample-deposit-1',
        bank: 'BPI (Bank of the Philippine Islands)',
        branch: 'Ayala Avenue',
        accountName: 'Maria Reyes Santos',
        accountType: 'Savings',
        accountNumber: '1234-5678-90',
        dateOpened: '2019-03-12',
        contactPerson: 'Liza Mendoza',
        contactNumber: '(02) 8555 0133',
      },
    ],
  };
}

export function buildSampleBorrowerProfile(isBusinessLoan: boolean, hasSpouse = false): BorrowerProfile {
  const permanentAddress: AddressParts = { street: 'Purok 3', barangay: 'Barangay San Isidro', city: 'Tarlac City', province: 'Tarlac', zip: '2300' };
  return {
    ...createBorrowerProfile(),
    addressParts: { 'borrower.permanentAddress': permanentAddress },
    cisNo: '01-00004512',
    birthplace: 'Makati City',
    citizenship: 'Filipino',
    mothersMaidenName: 'Lourdes Dela Cruz',
    landlineNo: '(02) 8555 0142',
    residentialAddressType: 'Own',
    residentialAddressInsured: 'No',
    permanentAddress: composeAddress(permanentAddress),
    permanentAddressType: 'Own',
    permanentAddressInsured: 'No',
    // The sample's residential address (from the application) differs from the permanent one.
    residentialSameAsPermanent: 'No',
    primaryIdExpiry: '2030-04-18',
    secondaryIdType: isBusinessLoan ? '' : 'SSS ID',
    secondaryIdNo: isBusinessLoan ? '' : '34-5678901-2',
    ...(hasSpouse
      ? {
          spouseBirthplace: 'Quezon City',
          spouseCitizenship: 'Filipino',
          spouseMothersMaidenName: 'Rosa Villanueva',
          spouseMobile: '+63 917 555 0199',
          spouseEmail: 'marco.santos@example.com',
          spouseResidentialAddressType: 'Own',
          spouseResidentialAddressInsured: 'No',
          spouseResidentialSameAsPermanent: 'No',
        }
      : {}),
    // Business Information's website and DTI — the business loan's, or a personal borrower's own business.
    companyWebsite: isBusinessLoan ? 'www.santosmerchandise.ph' : 'www.santosonlinestore.ph',
    // A personal borrower's own SSS / GSIS / UMID No.; a business's SSS No.
    sssUmidNo: '34-5678901-2',
    secDtiRegNo: isBusinessLoan ? 'DTI-2020-0456789' : 'DTI-2024-0123456',
    secDateRegistered: isBusinessLoan ? '2020-03-15' : '2024-06-10',
    secDateExpiration: isBusinessLoan ? '2030-03-15' : '2029-06-10',
  };
}

/** True while nothing has been entered in the profile. */
export function isProfileEmpty(profile: ApplicationProfile) {
  return JSON.stringify(profile) === JSON.stringify(createApplicationProfile());
}

// A sample correction + its audit trail, so the edited mark, the Activity
// Log and the Full Application flag can be seen: the residential address
// corrected after the officer's visit (a borrower change), and Branch
// filled in (an application change). Demo only.
export function buildSampleCorrections(source: { originalAddress: string; city: string; officer: string; branch: string }) {
  const day = 24 * 60 * 60 * 1000;
  // Two changes to the address by two people — the history piles up.
  const firstAddress = '12 Rizal St., Makati';
  const correctedParts = sampleMakati('12 Rizal Street', 'Barangay Poblacion');
  const correctedAddress = composeAddress(correctedParts);
  return {
    overrides: { 'residential-address': correctedAddress },
    addressParts: { 'residential-address': correctedParts },
    audit: [
      {
        id: 'sample-audit-branch',
        field: 'branch',
        label: 'Branch',
        from: '',
        to: source.branch,
        by: source.officer,
        at: new Date(Date.now() - 2 * day).toISOString(),
      },
      {
        id: 'sample-audit-address-1',
        field: 'residential-address',
        label: 'Residential Address',
        from: source.originalAddress,
        to: firstAddress,
        by: source.officer,
        at: new Date(Date.now() - 2 * day).toISOString(),
      },
      {
        id: 'sample-audit-address',
        field: 'residential-address',
        label: 'Residential Address',
        from: firstAddress,
        to: correctedAddress,
        by: 'Jaime Reyes',
        at: new Date(Date.now() - day).toISOString(),
      },
    ] as ProfileAuditEntry[],
  };
}
