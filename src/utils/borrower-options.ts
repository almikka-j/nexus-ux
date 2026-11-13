// ----------------------------------------------------------------------
// The borrower application's pick lists — one source for the borrower's
// onboarding steps and the admin Application Profile, so a value picked in
// one is always a valid option in the other.
// ----------------------------------------------------------------------

export const ID_TYPES = ['PhilSys / National ID', 'Philippine Passport', "Driver's License", 'UMID', 'SSS ID', 'PhilHealth ID'];

export const CIVIL_STATUSES = ['Single', 'Married', 'Widowed', 'Separated', 'Divorced'];

export const GENDERS = ['Male', 'Female'];

// Name prefixes — the borrower's preliminary application and the profile's co-makers.
export const PREFIXES = ['Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Engr.', 'Atty.'];

export const REFERRAL_SOURCES = [
  'Social Media',
  'Search Engine',
  'Referral from a Friend',
  'Advertisement',
  'Existing Customer',
  'Agent',
];

export const EMPLOYMENT_STATUSES = ['Employed', 'Self-Employed', 'Business Owner', 'OFW'];

// Address Type — the CI Report's labels (ci-report-consumer-sections.tsx
// ADDRESS_TYPE_OPTIONS own / rent / rent-free); kept in sync manually.
export const ADDRESS_TYPES = ['Own', 'Rent', 'Rent-free'];

// Other source of income / funds — the CI Report's Other Source of Income types.
export const INCOME_SOURCE_TYPES = ['Business Income', 'Rental Income', 'Freelance/Commission', 'Pension', 'Other'];
