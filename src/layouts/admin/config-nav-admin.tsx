import { Iconify } from 'src/components/iconify';

import { paths } from 'src/routes/paths';

// ----------------------------------------------------------------------

// "Application" groups every forward-moving intake/review step under one
// section: Account Solicitation (Initial Credit Checking, Call Report,
// Requirement Checklist, unfiltered — see ApplicationListView's
// `accountSolicitation` prop) alongside the Comprehensive Credit Checking
// disciplines, which are a parallel-work stage — Credit Investigation,
// Appraisal, and Financial Evaluation each have their own queue so they can
// later be assigned to and completed by different officers.
//
// Reconsideration is deliberately NOT included — being sent to
// Reconsideration means the application was already rejected at Initial
// Credit Checking, so it isn't a forward step in "the process." There is
// no nav entry for it — the "For Reconsideration" sidebar section that used
// to hold it and Negative List was removed (Negative List is back under the
// "⋯" menu, `moreItems`, since 2026-12-03); Reconsideration is still a
// real route (`paths.admin.applicationsByStep('reconsideration')`), just
// reached without a nav link
// (Reconsideration itself is routed to directly from Initial Credit
// Checking's own "Not Approved" outcome). See
// `docs/130-sales-reject-application.md`.
export const applicationItems = [
  { title: 'Account Solicitation', step: null, path: paths.admin.accountSolicitation },
  {
    title: 'Credit Investigation',
    step: 'creditInvestigation',
    path: paths.admin.applicationsByStep('creditInvestigation'),
  },
  {
    title: 'Appraisal',
    step: 'appraisal',
    path: paths.admin.applicationsByStep('appraisal'),
  },
  {
    title: 'Financial Evaluation',
    step: 'financialEvaluation',
    path: paths.admin.applicationsByStep('financialEvaluation'),
  },
  {
    title: 'Credit Scoring',
    step: 'creditScoring',
    path: paths.admin.applicationsByStep('creditScoring'),
  },
  {
    title: 'Credit Approval',
    step: 'creditApproval',
    path: paths.admin.applicationsByStep('creditApproval'),
  },
  {
    title: 'Presentation',
    step: 'presentation',
    path: paths.admin.applicationsByStep('presentation'),
  },
  {
    title: 'Reviews and Approval',
    step: 'reviewsApproval',
    path: paths.admin.applicationsByStep('reviewsApproval'),
  },
  // The memo approvals (2026-12-10) — moved out of Report Approvals, right under Reviews and Approval.
  { title: 'Memorandum Approval', step: null, path: paths.admin.memorandumApprovals },
  {
    title: 'Legal',
    step: 'legal',
    path: paths.admin.applicationsByStep('legal'),
  },
];

// Request-role screens: each is a dedicated queue for one specific
// role/decision in the appraisal (and CI Fee / Call Report) request flow
// — "Fee Approvals" (CI Fee + Appraisal Fee merged into one combined
// list, see docs/155-request-fee-approvals.md), the Appraiser's own "My
// Assignments" workspace, then "Report Approvals" (Call Report + the
// Appraisal Head Approval merged into one combined list, see
// docs/165-request-report-approvals.md) — not a step in the main
// forward-moving pipeline above. Grouped under the "Request" nav label
// (was "Approval" — renamed since this group now also contains the
// Appraiser's own workspace, not just approve/decline queues). None of
// these are filtered by `step` (that's `application-list-view.tsx`'s
// ?step= mechanism); each has its own dedicated view/route with its own
// row-filtering logic, so `step: null` throughout.
export const approvalItems = [
  { title: 'Fee Approvals', step: null, path: paths.admin.feeApprovals },
  { title: 'Report Approvals', step: null, path: paths.admin.reportApprovals },
  { title: 'Appraiser', step: null, path: paths.admin.appraisalAppraiser },
  { title: 'Payment Verification', step: null, path: paths.admin.payment },
];

// "Loan Processing" (2026-12-11): what happens once the client has accepted the Approval Letter in
// Reviews and Approval — Loan Availment for now (runs in parallel with Legal).
export const loanProcessingItems = [
  { title: 'Loan Availment', step: null, path: paths.admin.loanAvailment },
  { title: 'Amortization Schedule', step: null, path: paths.admin.amortizationSchedule },
  { title: 'PN & Disclosure', step: null, path: paths.admin.pnDisclosure },
  // Request Release (2026-12-29): the Request for Loan Release, after the PN & Disclosure.
  { title: 'Request Release', step: null, path: paths.admin.releaseRequest },
];

// The nav's "⋯" (more) menu (2026-12-03): pages that aren't steps or
// request queues — Negative List and Legal Document Management (Reports moved into the Application
// Profile's Reports button, 2026-12-28).
export const moreItems = [
  { title: 'Negative List', step: null, path: paths.admin.negativeList },
  { title: 'Legal Document Management', step: null, path: paths.admin.legalDocuments },
];

export const adminNavData = [
  {
    title: 'Dashboard',
    path: paths.admin.dashboard,
    icon: <Iconify width={24} icon="solar:widget-2-bold-duotone" />,
  },
  {
    title: 'Application',
    path: null,
    icon: <Iconify width={24} icon="solar:document-text-bold-duotone" />,
    children: applicationItems,
  },
  {
    title: 'Request',
    path: null,
    icon: <Iconify width={24} icon="solar:wallet-money-bold-duotone" />,
    children: approvalItems,
  },
  {
    title: 'Loan Processing',
    path: null,
    icon: <Iconify width={24} icon="solar:hand-money-bold-duotone" />,
    children: loanProcessingItems,
  },
  {
    // Rendered as an icon-only "⋯" button in the top nav (`iconOnly`).
    title: 'More',
    path: null,
    iconOnly: true,
    icon: <Iconify width={24} icon="eva:more-horizontal-fill" />,
    children: moreItems,
  },
];

// Resolve both list filters and per-application review routes to the same
// canonical step key. This keeps navigation state stable while moving between
// a filtered queue and an applicant's actual process page.
export function getAdminReviewStep(pathname: string, searchStep: string | null) {
  if (pathname === paths.admin.applications) {
    return searchStep ?? 'creditChecking';
  }

  const routeStep = pathname.match(
    /^\/admin\/applications\/[^/]+\/(credit-checking|reconsideration|call-report|requirement-checklist|credit-investigation|appraisal|financial-evaluation|credit-scoring|credit-approval|presentation|reviews-and-approval|legal)$/
  )?.[1];

  return {
    'credit-checking': 'creditChecking',
    reconsideration: 'reconsideration',
    'call-report': 'callReport',
    'requirement-checklist': 'requirementChecklist',
    'credit-investigation': 'creditInvestigation',
    appraisal: 'appraisal',
    'financial-evaluation': 'financialEvaluation',
    'credit-scoring': 'creditScoring',
    'credit-approval': 'creditApproval',
    presentation: 'presentation',
    'reviews-and-approval': 'reviewsApproval',
    legal: 'legal',
  }[routeStep ?? ''] ?? null;
}

export function isAdminNavChildActive(
  child:
    | (typeof applicationItems)[number]
    | (typeof approvalItems)[number]
    | (typeof loanProcessingItems)[number]
    | (typeof moreItems)[number],
  pathname: string,
  searchStep: string | null
) {
  if (child.step === null) {
    const base = child.path.split('?')[0];
    // Memorandum Approval (2026-12-10): its memo pages (/admin/memorandum-approvals/[id]) keep the
    // nav item active too. Only this one — Account Solicitation's path is a prefix of every step's.
    // Loan Availment's Processing Slip (/admin/loan-availment/[id], 2026-12-11) too.
    const withDetail = base === paths.admin.memorandumApprovals || base === paths.admin.loanAvailment || base === paths.admin.amortizationSchedule || base === paths.admin.pnDisclosure || base === paths.admin.releaseRequest;
    return pathname === base || (withDetail && pathname.startsWith(`${base}/`));
  }
  return getAdminReviewStep(pathname, searchStep) === child.step;
}

export function isAdminNavSectionActive(
  item: (typeof adminNavData)[number],
  pathname: string,
  searchStep: string | null
) {
  return !!item.children?.some((child) =>
    isAdminNavChildActive(child, pathname, searchStep)
  );
}
