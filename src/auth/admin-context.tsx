'use client';

import { useMemo, useState, useEffect, useContext, createContext } from 'react';

import {
  createInitialFinancialStatementDetails,
  hydrateFinancialStatementDetails,
  patchFinancialStatementDetails,
  type FinancialStatementDetails,
} from 'src/auth/financial-statement-details';
import { syncStepCompletion } from 'src/auth/step-completion';
import {
  createBorrowerProfile,
  hydrateBorrowerProfile,
  createApplicationProfile,
  hydrateApplicationProfile,
  type BorrowerProfile,
  type ApplicationProfile,
} from 'src/sections/admin/application-profile/application-profile';
import type { RequirementDocStatus } from 'src/sections/admin/requirement-checklist-docs';
import { REQUIREMENT_DOC_META, APPRAISAL_DOC_META } from 'src/sections/admin/requirement-checklist-docs';
import { buildSampleCreditScoring } from 'src/sections/admin/credit-scoring/sample-credit-scoring';
import { createComaker, toCiComakers, hydrateComakers } from 'src/sections/admin/call-report/call-report-comakers';
import type { Comaker } from 'src/sections/admin/comakers/comaker';
import {
  createBlankBalanceSheet,
  migrateLegacyBalanceSheet,
} from 'src/sections/admin/financial-statement-model';
import type { BalanceSheetRowKey, BalanceSheetValues } from 'src/sections/admin/financial-statement-model';
import {
  isFinancialReportPartFilled,
  hydrateFinancialReportApprovals,
  createInitialFinancialReportApprovals,
} from 'src/sections/admin/financial-report-approvals';
import type {
  FinancialReportPart,
  FinancialReportApprovals,
} from 'src/sections/admin/financial-report-approvals';
import {
  createInitialCreditScoring,
  hydrateCreditScoring,
  patchCreditScoringCriterion,
  patchCreditScoringFinalAssessment,
  patchCreditScoringOverlay,
  patchCreditScoringProfile,
  patchCreditScoringRedFlag,
  submitCreditScoringDraft,
  isCreditScoringLocked,
  approveCreditScoringDraft,
  declineCreditScoringDraft,
} from 'src/sections/admin/credit-scoring/credit-scoring-state';
import type {
  CreditScoringCriterionEntry,
  CreditScoringCriterionId,
  CreditScoringDraft,
  CreditScoringFinalAssessment,
  CreditScoringOverlayAnswer,
  CreditScoringProfile,
  CreditScoringRedFlagAnswer,
  CreditScoringReportSnapshot,
} from 'src/sections/admin/credit-scoring/credit-scoring-types';
import {
  creditApprovalStatus,
  createInitialCreditApproval,
  hydrateCreditApproval,
  isCreditApprovalLocked,
  decideCreditApprovalDraft,
  submitCreditApprovalDraft,
} from 'src/sections/admin/credit-approval/credit-approval-state';
import { buildSampleCreditApproval } from 'src/sections/admin/credit-approval/sample-credit-approval';
import type {
  CreditApprovalDraft,
  CreditApprovalDecision,
  CreditApprovalSnapshot,
} from 'src/sections/admin/credit-approval/credit-approval-types';
import {
  canDecline,
  votingOpen,
  newAttendeeId,
  createAttendee,
  canSendToVote,
  presentationStage,
  hydratePresentation,
  restartPresentation,
  canSubmitLegalNotes,
  createInitialPresentation,
} from 'src/sections/admin/presentation/presentation-state';
import { buildSampleVotes, completeThrough, buildSamplePresentation } from 'src/sections/admin/presentation/sample-presentation';
import { legalRows, generateDoc, uploadSignedDoc, sendDocForSigning, canDecide, hydrateLegal, allGenerated, createLegalDoc, createInitialLegal } from 'src/sections/admin/legal/legal-state';
import { buildSampleLegal, SAMPLE_LEGAL_COLLATERALS, SAMPLE_LEGAL_COLLATERAL_PREFIX } from 'src/sections/admin/legal/sample-legal';
import { newAnnotationId, annotationPending, annotationChanges, createAnnotationFee, annotatedCollateralIds, type AnnotationFeeDraft } from 'src/sections/admin/legal/annotation-fee';
import { isSettled, canRespond, memoReady, memoEndorsementStamp, memoAttendeesFrom, pendingAmendments, canProceedToLegal, restartForRevision, retainCreditApproval, reviewsApprovalStage, hydrateReviewsApproval, createInitialReviewsApproval } from 'src/sections/admin/reviews-approval/reviews-approval-state';
import { SAMPLE_NEGATIVE_LIST, type NegativeListProcess } from 'src/sections/admin/negative-list';
import { sampleMemoFields, buildSampleMemoVotes, simulateMemorandumOutcome, fillReviewsApprovalSampleInPlace } from 'src/sections/admin/reviews-approval/sample-reviews-approval';
import type { ClientResponse, MemorandumFields, CollateralAmendment, ReviewsApprovalDraft } from 'src/sections/admin/reviews-approval/reviews-approval-types';
import { NOTED_DOCS, notedApproval, checkedApproval, approvedApproval, returnedApproval, submittedApproval, type LoanProcessingDoc } from 'src/sections/admin/loan-processing/loan-processing-approval';
import { hydrateReleaseRequest, sampleReleaseRequest, createInitialReleaseRequest, type ReleaseRequestDraft } from 'src/sections/admin/release-request/release-request-state';
import { hydrateAmortization, sampleAmortization, createInitialAmortization, type AmortizationDraft, type AmortizationDefaults } from 'src/sections/admin/amortization-schedule/amortization-state';
import { hydratePnDisclosure, samplePnDisclosure, createInitialPnDisclosure, type PnDisclosureDraft } from 'src/sections/admin/pn-disclosure/pn-disclosure-state';
import { hydrateLoanAvailment, sampleLoanAvailment, loanAvailmentMissing, createInitialLoanAvailment, type LoanAvailmentDraft } from 'src/sections/admin/loan-availment/loan-availment-state';
import { SAMPLE_LEGAL_DOCUMENTS } from 'src/sections/admin/credit-approval/sample-credit-approval';
import { hydrateFinancialOverview, buildSampleFinancialOverview, createInitialFinancialOverview } from 'src/sections/admin/financial-overview/financial-overview-state';
import type { FinancialEvaluationOverview } from 'src/sections/admin/financial-overview/financial-overview-types';
import type { LegalContext } from 'src/sections/admin/legal/legal-templates';
import type { LegalDraft, LegalDecision } from 'src/sections/admin/legal/legal-types';
import type { LegalDocument } from 'src/sections/admin/credit-approval/credit-approval-types';
import type {
  Committee,
  AttendeeVote,
  PresentationDraft,
  PresentationAttendee,
} from 'src/sections/admin/presentation/presentation-types';

// ----------------------------------------------------------------------

export type AdminUser = {
  email: string;
  firstName: string;
  lastName: string;
};

export type CreditCheckDecision = 'pending' | 'approved' | 'rejected';

/**
 * Whether the (simulated) AI review of the uploaded bureau reports came back
 * clean or found a negative record. `'pending'` until all 5 bureau reports
 * are uploaded; computed exactly once per upload session (see
 * `simulateBureauFinding` in `src/sections/admin/simulate-bureau-finding.ts`)
 * and then sticky — both the Initial Credit Checking page (to decide whether
 * to show `NegativeCreditReportCard`) and `CreditCheckingResultModal` (to
 * decide which content to render) read this same stored value, so they can
 * never disagree.
 */
export type BureauFindingStatus = 'pending' | 'clean' | 'negative';

/** Which bureau's reason pool a negative finding was drawn from — see
 * `simulateBureauFinding` for the reason pools themselves (sourced from the
 * PGFC bureau acceptance/disposition policy table). `null` when
 * `bureauFindingStatus` is not `'negative'`. */
export type BureauFindingBureau = 'NFIS' | 'CMAP' | null;

export type CreditChecking = {
  documentUploaded: boolean;
  documentName: string | null;
  decision: CreditCheckDecision;
  bureauFindingStatus: BureauFindingStatus;
  /** The specific bureau whose reason pool produced the negative finding —
   * set alongside `bureauFindingStatus`/`bureauFindingReason` in the same
   * `simulateBureauFinding` call, sticky for the same reason. */
  bureauFindingBureau: BureauFindingBureau;
  /** The specific policy reason (e.g. "Court Case due to Estafa") that
   * produced the negative finding — see `bureauFindingBureau`. */
  bureauFindingReason: string | null;
  /**
   * Free-form notes the credit-checking officer types while reviewing —
   * carries forward and is shown read-only on later steps (starting with
   * Call Report, via ApplicationDetailsCard) so the next reviewer can see
   * what the officer who handled Initial Credit Checking observed.
   */
  notes: string;
  /**
   * The reason typed into the confirmation dialog when choosing "No" or
   * "For Reconsideration" — distinct from `notes` above (which is a general,
   * always-visible observation field), this is captured only at the moment
   * of that specific decision and shown on the Reconsideration screen as the
   * reason it was sent there.
   */
  decisionReason: string;
  /**
   * Unused — was the officer's own free-text recommendation, editable
   * directly in CreditCheckingResultModal's "Recommendation & Remarks"
   * section. That field was removed: remarks in the result modal now come
   * only from flows like "Proceed with Justification"
   * (justificationText/justificationDocument), not manual typing. Left in
   * place rather than deleted, matching this file's convention of not
   * tearing out state when only its UI is removed.
   */
  officerRecommendation: string;
  /**
   * Optional supporting document attached to the "Proceed with Justification"
   * modal (shown only when bureauFindingStatus === 'negative') — stored as a
   * base64 data URL, same reasoning as every other upload in this prototype
   * (no real file storage backend). Cleared alongside the rest of the
   * negative-finding/justification state by resetNegativeCreditReport-style
   * flows if the officer starts over.
   */
  justificationDocument: { fileName: string; fileData: string } | null;
  /**
   * The officer's typed justification text from that same "Proceed with
   * Justification" modal — previously only folded into the officer-notes
   * log entry (buildOfficerNoteEntry), with no field of its own, so
   * CreditCheckingResultModal's "Recommendation & Remarks" section had no
   * way to surface it next to justificationDocument.
   */
  justificationText: string;
  // The six per-bureau results tables are no longer stored here. Each bureau
  // now holds an array of uploaded report files (`cibiForm.reportFiles`,
  // `loandexFiles`, `cicFiles`, `cmapFiles`, `nfisBapFiles`,
  // `pgfcExposureFiles` on `ApplicationReview`), and each file carries its
  // own seeded sample rows. `useAdmin().bureauResultRows` exposes the
  // flattened-across-files arrays (`cmapCases`, `bapNfisRecords`, …) that the
  // risk engine and result modal consume, so those consumers didn't need to
  // learn the per-file shape.
};

export type CmapCase = {
  id: string;
  defendantSubject: string;
  plaintiff: string;
  natureOfCase: string;
  amountInvolved: string;
  caseNo: string;
  dateFiled: string;
  status: string;
  creditRiskRemarks: string;
};

export type BapNfisRecord = {
  id: string;
  lendingInstitution: string;
  facility: string;
  originalLoanAmount: string;
  dateGranted: string;
  maturityDate: string;
  outstandingBalance: string;
  paymentHistory: string;
  statusRemarks: string;
};

export type CibiResult = {
  id: string;
  provider: string;
  facilityType: string;
  originalAmount: string;
  outstandingBalance: string;
  overdueAmount: string;
  monthlyAmortization: string;
  paymentStatus: string;
  remarks: string;
};

export type CicContract = {
  id: string;
  contractCode: string;
  contractType: string;
  maturityDate: string;
  outstandingBalance: string;
  overdueAmount: string;
  monthlyAmortization: string;
  contractStatus: string;
  remarks: string;
};

export type LoandexRecord = {
  id: string;
  bankInstitution: string;
  loanFacility: string;
  maturityDate: string;
  outstandingBalance: string;
  overdueAmount: string;
  monthlyAmortization: string;
  accountStatus: string;
  remarks: string;
};

export type PgfcExposureRecord = {
  id: string;
  principalBalance: string;
  interestBalance: string;
  maturityDate: string;
  remainingTerm: string;
  lastPaymentDate: string;
  monthlyAmortization: string;
  paymentStatus: string;
  remarks: string;
};

export type CibiForm = {
  firstName: string;
  middleName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  contactType: string;
  contactNumber: string;
  addressRegion: string;
  addressProvince: string;
  addressCity: string;
  addressStreet: string;
  idType: string;
  idNumber: string;
  creditPurpose: string;
  creditType: string;
  financedAmount: string;
  terms: string;
  installment: string;
  submitted: boolean;
  /**
   * The returned CIBI report(s). The Create Report / Submit to CIBI intake
   * flow above is unchanged; only the returned document became multi-file —
   * an officer can attach more than one report file, each carrying its own
   * seeded `CibiResult` rows. Was `reportFile`/`reportFileName`/
   * `reportUploadedAt` (three scalars) before multi-file support.
   */
  reportFiles: BureauReportFile[];
};

// One uploaded bureau report file plus the sample results-table rows seeded
// for it. Every bureau (CIBI's returned report, LOANDEX, CIC, CMAP, NFIS/BAP,
// PGFC Existing Exposure) now holds an *array* of these — an officer can
// upload multiple files per bureau, and each file renders its own results
// table (see bureau-reports-card.tsx / bureau-results-tables.tsx). `rows`
// holds 2–3 canned rows of that bureau's row type, seeded when the file is
// added and re-seeded fresh when the file is replaced; there is still no
// officer-editable entry flow. Replaced the single `BureauUpload` object
// (`{fileName, fileData, uploadedAt}`) that each bureau held before.
export type BureauReportFile = {
  id: string;
  fileName: string;
  fileData: string;
  uploadedAt: string;
  rows: BureauResultRow[];
};

export type BureauResultRow =
  | CmapCase
  | BapNfisRecord
  | CibiResult
  | CicContract
  | LoandexRecord
  | PgfcExposureRecord;

/** Which bureau an `addBureauReportFiles`/`replaceBureauReportFile`/
 * `removeBureauReportFile` call targets. `'cibi'` maps to
 * `cibiForm.reportFiles`; the rest map to the same-named `*Files` array on
 * `ApplicationReview`. */
export type BureauFileKind = 'cibi' | 'loandex' | 'cic' | 'cmap' | 'nfisBap' | 'pgfcExposure';

// Retained (unused) alias — kept rather than deleted, matching this file's
// convention of not tearing out exported names other code may still import.
export type BureauUpload = {
  fileName: string | null;
  fileData: string | null;
  uploadedAt: string | null;
};

export type LoandexUpload = BureauUpload;

// One recorded decision on the application, with its remarks and proof —
// shown as the Decision History (AdminDecisionHistory). Appended, never
// overwritten, so every round stays visible.
export type DecisionHistoryKind = 'sales-reject' | 'reconsideration' | 'rejected';
export type DecisionHistoryEntry = {
  id: string;
  kind: DecisionHistoryKind;
  /** e.g. 'Initial Credit Checking' */
  step: string;
  at: string;
  by: string;
  remarks: string;
  files: { fileName: string; fileData: string }[];
};

export type Reconsideration = {
  notes: string;
  decision: CreditCheckDecision;
};

// The four repeatable lists on the manual Negative Credit Checking Report
// share one entry shape — `label` is "Account Name" for `accountFindings`
// and the one free-text line for each of the three special sections.
export type NegativeReportEntryListKey =
  | 'accountFindings'
  | 'cancelledCreditCards'
  | 'adverseClassifiedLoans'
  | 'closedCurrentAccounts';

export type NegativeReportEntry = {
  id: string;
  label: string;
  findings: string;
};

/**
 * Filled out by the officer only when `CreditChecking.bureauFindingStatus`
 * comes back `'negative'` — see `NegativeCreditReportCard`. Every field is
 * optional except `recommendationRemarks`, which is required before
 * `submitted` can be set to `true`. `to`/`from`/`date`/`subject` are not
 * stored here — they're either fixed strings or trivially derived at render
 * time (see `NegativeCreditReportCard` and `CreditCheckingResultModal`).
 */
export type NegativeCreditReport = {
  thru: string;
  negativeRecordText: string;
  accountFindings: NegativeReportEntry[];
  cancelledCreditCards: NegativeReportEntry[];
  adverseClassifiedLoans: NegativeReportEntry[];
  closedCurrentAccounts: NegativeReportEntry[];
  recommendationRemarks: string;
  submitted: boolean;
};

export type InteractionType = 'in-person' | 'phone' | 'video';
export type IdentityStatus = 'confirmed' | 'for-verification' | 'unable-to-confirm';
export type IdentityBasisItem = 'app-data-matched' | 'valid-government-id' | 'verification-questions' | 'other';

export type ValidationStatus = 'confirmed' | 'changed' | 'unable-to-verify' | '';

export type LoanFacilityType = 'sme-business' | 'clean-loan' | 'sangla-titulo' | 'clubflex-direct' | 'clubflex-financing';

export type LoanPurposeType =
  | 'additional-working-capital'
  | 'new-business-venture'
  | 'loan-take-out-refinancing'
  | 'home-renovation-construction'
  | 'residential-property-acquisition'
  | 'commercial-property-acquisition'
  | 'machinery-equipment-acquisition'
  | 'club-share-acquisition'
  | 'raw-land-acquisition-development'
  | 'bridge-financing'
  | 'other';

export type WorkingCapitalUse =
  | 'inventory-stock'
  | 'raw-materials'
  | 'supplier-payments'
  | 'payroll-employee-costs'
  | 'operating-expenses'
  | 'seasonal-working-capital'
  | 'contract-project-financing'
  | 'cash-flow-support'
  | 'business-expansion'
  | 'other';

export type RepaymentSourceType =
  | 'employment-salary'
  | 'business-income'
  | 'rental-income'
  | 'remittance'
  | 'pension'
  | 'professional-fees'
  | 'commission-based'
  | 'dividend-investment-income'
  | 'other';

export type EmploymentTenureRange = 'lt-1' | '1-3' | '3-5' | 'gt-5';

export type CollateralDeclarationType =
  | 'real-estate'
  | 'club-share'
  | 'vehicle'
  | 'equipment'
  | 'inventory'
  | 'receivables'
  | 'unsecured'
  | 'corporate-guarantee'
  | 'other';

export type YesNoVerify = 'yes' | 'no' | 'for-verification';
export type PaymentHistoryDescriptor = 'on-time' | 'minor-delays' | 'major-delays' | 'for-verification';

export type UnderstandingLevel = 'fully-understood' | 'clarification-required' | 'not-yet-discussed';
export type LoanTermItem =
  | 'interest-rate'
  | 'loan-amount'
  | 'loan-term'
  | 'monthly-amortization'
  | 'processing-fees'
  | 'documentary-requirements'
  | 'collateral-requirements'
  | 'loan-release-process'
  | 'pre-termination-prepayment-policy';

export type ProposalInterestRateBasis = 'monthly' | 'annual';
// 'other' is kept only for older call reports; it is no longer offered.
export type ProposalComputationType = 'discounted' | 'balloon' | 'diminishing-balance' | 'add-on' | 'other';
export type RequiredDocSet =
  | 'mpl-locally-employed'
  | 'mpl-self-employed'
  | 'mpl-ofw'
  | 'mpl-seafarer'
  | 'sme-sole-proprietor'
  | 'sme-partnership'
  | 'sme-corporation'
  | 'sme-cooperative'
  | 'sangla-titulo'
  | 'club-share';

export type AoPreliminaryRiskLevel = 'low' | 'moderate' | 'high' | 'unable-to-determine';
export type RiskDriverItem = 'character' | 'capacity' | 'collateral' | 'kyc' | 'documentation' | 'information-consistency';
export type CallDispositionType =
  | 'proceed-to-next-process'
  | 'proceed-subject-to-requirements'
  | 'additional-verification'
  | 'follow-up-call'
  | 'sales-reject-decline';

export type SystemVarianceStatus = 'none' | 'noted' | '';

export type ValidationItemKey =
  | 'identityAuthorizedRep'
  | 'loanFacility'
  | 'loanPurpose'
  | 'primaryRepaymentSource'
  | 'businessEmploymentInfo'
  | 'existingLoansObligations'
  | 'residenceBusinessAddress'
  | 'collateralSecurityDeclaration'
  | 'comakerGuarantee';

export type ExistingLoanRow = {
  id: string;
  lender: string;
  loanType: string;
  outstandingBalance: string;
  monthlyPayment: string;
};

export type LoanTakeOutInfo = {
  currentLender: string;
  outstandingBalance: string;
  estimatedPayoffAmount: string;
  remainingLoanTerm: string;
  reasonForTakeOut: string;
  status: string;
};

// The universal co-maker (2026-12-28, src/sections/admin/comakers/comaker.ts) — the same fields on
// every page.
export type CallReportComakerChange = Omit<Comaker, 'id'>;

// One co-maker / guarantor on the Call Report (Application Validation item 9).
export type CallReportComaker = Comaker;

export type CiComakerEntry = {
  id: string;
  name: string;
  relationshipToBorrower: string;
  address: string;
  contactNumber: string;
  occupation: string;
  monthlyIncome: string;
};

export type CiChildEntry = {
  id: string;
  name: string;
  age: string;
  occupationOrSchool: string;
};

export type CiTradeEntry = {
  id: string;
  name: string;
  address: string;
  contactNumber: string;
  natureOfDealing: string;
  yearsOfDealing: string;
};

export type CiReportType = 'commercial' | 'consumer' | '';

export type CiCommercialTradeEntry = {
  id: string;
  companyName: string;
  contactPerson: string;
  position: string;
  mobileNumber: string;
  email: string;
  telephoneNo: string;
  localExtension: string;
  transactionDetails: string;
  paymentTerms: string;
  yearsOfContract: string;
  remarks: string;
};

export type CiManagementEntry = {
  id: string;
  fullName: string;
  birthdate: string;
  birthPlace: string;
  nationality: string;
  spousePartner: string;
  homeAddress: string;
  jobTitle: string;
  education: string;
  otherBusiness: string;
  tin: string;
  mobileNumber: string;
};

// A stockholder/sub-stockholder's own type — "Individual" or
// "Corporation" — drives the Name/Company Name label swap, and (for a
// top-level stockholder only) whether nested sub-stockholders show at
// all. Replaces the older isCorporation 'yes'/'no' boolean with the
// explicit type the business-type-conditional spec asks for.
export type CiStockholderType = 'individual' | 'corporation' | '';

export type CiSubStockholderEntry = {
  id: string;
  name: string;
  stockholderType: CiStockholderType;
  amountSubscribed: string;
  amountPaidUp: string;
  percentageShare: string;
};

export type CiStockholderEntry = {
  id: string;
  stockholderType: CiStockholderType;
  name: string;
  amountSubscribed: string;
  amountPaidUp: string;
  percentageShare: string;
  subStockholders: CiSubStockholderEntry[];
};

// Board of Trustees entry — shown instead of Stockholders when the
// business is a Cooperative.
export type CiTrusteeEntry = {
  id: string;
  fullName: string;
  position: string;
  birthdate: string;
};

// Commercial Bank Verification entry — a separate, fuller shape from the
// Consumer branch's own CiBankAccountEntry (adds Branch, Date Verified,
// Experience, and a bank contact), same reasoning as
// CiCommercialTradeEntry being its own type instead of reusing
// CiTradeEntry.
export type CiCommercialBankAccountEntry = {
  id: string;
  bankName: string;
  branch: string;
  accountNumber: string;
  accountType: string;
  averageDailyBalance: string;
  dateVerified: string;
  experience: string;
  contactPerson: string;
  contactNumber: string;
};

// A single uploaded file in the Commercial "Additional Documents" card —
// an open-ended, officer-labelled attachment list, distinct from the
// fixed Document Checklist elsewhere in this app (CreditInvestigationDoc)
// — no status/review tracking, just "what is this file" + the file
// itself, same minimal shape as AppraisalReport's own CollateralPhoto
// entries (fileName/fileUrl/uploadedAt), plus a label since these aren't
// all photos.
export type CiCommercialDocumentEntry = {
  id: string;
  label: string;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
};

// Matches a reference tool's own "Other Source of Income" form exactly:
// an Income Type picker, the company it comes from, who owns it, and
// what percent share the applicant holds in it — replaces the older
// source/monthlyAmount/remarks shape entirely (no production data
// existed to migrate, since this app's state is per-browser
// localStorage, same reasoning as the Commercial Stockholders rework).
export type CiIncomeSourceEntry = {
  id: string;
  incomeType: string;
  companyName: string;
  owner: string;
  percentOfShare: string;
  remarks: string;
};

// A single uploaded file in the Consumer "Additional Documents" card —
// same minimal shape as the Commercial branch's own
// CiCommercialDocumentEntry (open-ended, officer-labelled, no
// status/review tracking).
export type CiConsumerDocumentEntry = {
  id: string;
  label: string;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
};

export type CiBankAccountEntry = {
  id: string;
  bankName: string;
  accountType: string;
  accountNumber: string;
  averageMonthlyBalance: string;
};

export type NextStepItem =
  | 'submit-proof-of-income'
  | 'submit-bank-statements'
  | 'submit-business-documents'
  | 'submit-utility-bills'
  | 'submit-credit-card-statements'
  | 'verify-employment'
  | 'verify-business'
  | 'verify-residence'
  | 'conduct-site-visit'
  | 'submit-collateral-documents'
  | 'request-appraisal'
  | 'schedule-follow-up-call'
  | 'proceed-to-next-process'
  | 'other';

export type ResponsibleParty = 'borrower' | 'account-officer' | 'credit-officer' | 'other';

export type InterestRateBasis = 'monthly' | 'annual';
export type ComputationType = 'diminishing-balance' | 'add-on-rate' | 'other';
export type PaymentFrequency = 'monthly' | 'quarterly' | 'semi-annual' | 'other';

export type AdjustmentReason =
  | 'income-capacity'
  | 'existing-obligations'
  | 'collateral-value'
  | 'credit-risk'
  | 'exceeds-affordability'
  | 'borrower-requested'
  | 'officer-recommendation'
  | 'other';

export type RequiredDocItem =
  | 'latest-payslip'
  | 'itr'
  | 'bir-2316'
  | 'coe'
  | 'bank-statements'
  | 'business-registration'
  | 'financial-statements'
  | 'utility-bills'
  | 'credit-card-statements'
  | 'collateral-ownership-docs'
  | 'tax-declaration'
  | 'transfer-certificate-title'
  | 'vehicle-registration'
  | 'appraisal-report'
  | 'co-maker-documents'
  | 'guarantor-documents'
  | 'other';

export type ConditionItem =
  | 'income-verification'
  | 'employment-verification'
  | 'business-verification'
  | 'residence-verification'
  | 'satisfactory-bureau-checking'
  | 'collateral-appraisal'
  | 'complete-documents'
  | 'additional-collateral'
  | 'co-maker-or-guarantor'
  | 'reduction-of-amount'
  | 'adjustment-of-term'
  | 'other';

export type PreliminaryRecommendation =
  | 'proceed-as-requested'
  | 'proceed-with-revised-terms'
  | 'proceed-with-conditions'
  | 'needs-additional-verification'
  | 'schedule-follow-up'
  | 'hold'
  | 'do-not-proceed';

// 'for-revision': the officer sent the application back to Initial Credit
// Checking (Call Report → Revise); proceeding again needs a justification.
export type CallReportApprovalStatus = 'not-submitted' | 'pending-approval' | 'approved' | 'for-revision';

export type CallReport = {
  callReportApprovalStatus: CallReportApprovalStatus;
  callReportSubmittedAt: string | null;
  callReportApprovedAt: string | null;
  // The approver's typed name — there is no real second-officer login in
  // this prototype (same convention as Appraisal's/CI Fee's simulated
  // approvals), so this is how "who approved this Call Report" is
  // captured. Set only by the Call Report Approval screen's Approve
  // action; null until then.
  callReportApprovedBy: string | null;
  decisionReason: string;
  /** Why the officer sent it back (Revise); kept after the re-proceed. */
  revisionReason: string;
  revisionRequestedAt: string | null;

  // 1. Interaction Record
  interactionType: InteractionType | '';
  callVisitDate: string;
  callTime: string;
  interviewedPerson: string;
  relationshipToBorrower: string;
  identityStatus: IdentityStatus | '';
  identityBasis: IdentityBasisItem[];
  identityBasisOther: string;

  // 2. Application Validation
  validation: Record<ValidationItemKey, ValidationStatus>;
  materialChangesNotes: string;

  identityAuthorizedRepChangedTo: string;
  identityAuthorizedRepChangeReason: string;

  loanFacilityChangedTo: LoanFacilityType | '';
  loanFacilityChangeReason: string;

  loanPurposeChangedTo: LoanPurposeType | '';
  loanPurposeOtherText: string;
  workingCapitalUse: WorkingCapitalUse | '';
  workingCapitalUseOtherText: string;
  loanTakeOutInfo: LoanTakeOutInfo;

  primaryRepaymentSourceChangedTo: RepaymentSourceType | '';
  repaymentSourceOtherText: string;

  employerBusinessNameChanged: string;
  employmentBusinessAddressChanged: string;
  declaredMonthlyIncomeChanged: string;
  employmentBusinessTenureChanged: EmploymentTenureRange | '';
  businessEmploymentOtherChange: string;

  existingLoanRows: ExistingLoanRow[];

  residenceBusinessAddressChangedTo: string;
  residenceBusinessAddressChangeReason: string;

  collateralDeclarationChangedTo: CollateralDeclarationType[];
  collateralDeclarationOtherText: string;

  // Any number of co-makers / guarantors; `comakers` is the CI-facing copy.
  comakerChanges: CallReportComaker[];
  comakers: CiComakerEntry[];

  // 3. AML / KYC Questions
  amlIsPep: YesNoVerify | '';
  amlIsPgfcRelatedParty: YesNoVerify | '';
  amlHasExistingLoans: YesNoVerify | '';
  amlPaymentHistory: PaymentHistoryDescriptor | '';
  amlHasReturnedChecks: YesNoVerify | '';
  amlHasPastDueObligations: YesNoVerify | '';

  // 4. Customer Understanding of Loan Terms & Requirements
  understandingLevel: UnderstandingLevel | '';
  termsUnderstood: LoanTermItem[];
  concernsClarifications: string;

  // 6. Proposed Loan Package (PDF's own section number — see source PDF)
  originalRequestedAmount: string;
  proposalInterestRate: string;
  proposalInterestRateBasis: ProposalInterestRateBasis | '';
  proposedFacilityProduct: string;
  // The required-documents set for this loan (Set Required Doc).
  requiredDocSet: RequiredDocSet | '';
  proposalComputationType: ProposalComputationType | '';
  proposalComputationTypeOther: string;
  proposedLoanAmount: string;
  estimatedMonthlyAmortization: string;
  proposedLoanTermMonths: string;
  otherRequest: string;

  // 7. AO Preliminary Risk & Call Disposition
  /**
   * The officer's own preliminary risk rating for this application, based on
   * the call — distinct from primaryRiskDrivers (what drives the risk) and
   * callDisposition (what to do about it). Neither of those actually states
   * a risk level, which the card's own title promises.
   */
  preliminaryRiskLevel: AoPreliminaryRiskLevel | '';
  primaryRiskDrivers: RiskDriverItem[];
  callDisposition: CallDispositionType | '';
  reasonKeyCondition: string;

  // 8. NEXUS System Validation / Exception Handoff (rendered on-page as
  // "AI review, summary & recommendation"). aoVsSystemVariance/
  // varianceExplanation are computed by buildCallReportVariance()
  // (comparing preliminaryRiskLevel against the system's own AI
  // recommendation level) on "Refresh AI Review" — not officer-entered,
  // despite still being plain persisted fields like the rest of this shape.
  aiSummary: string;
  aiExceptions: string;
  aiRecommendation: string;
  aoVsSystemVariance: SystemVarianceStatus;
  varianceExplanation: string;

  // Account Officer Endorsement Declaration — unused. EndorsementDeclarationCard
  // and CallReportResultModal both show Account Officer / Date-Time read-only,
  // derived live from application.assignedOfficer and
  // review.stepTimestamps.callReport instead of these fields. Left in place
  // rather than deleted, matching this file's convention of not tearing out
  // state when only its UI is removed.
  accountOfficerName: string;
  accountOfficerDateTime: string;
};

export function createExistingLoanRow(): ExistingLoanRow {
  return { id: crypto.randomUUID(), lender: '', loanType: '', outstandingBalance: '', monthlyPayment: '' };
}

function createEmptyLoanTakeOutInfo(): LoanTakeOutInfo {
  return {
    currentLender: '',
    outstandingBalance: '',
    estimatedPayoffAmount: '',
    remainingLoanTerm: '',
    reasonForTakeOut: '',
    status: '',
  };
}

function createEmptyValidation(): Record<ValidationItemKey, ValidationStatus> {
  return {
    identityAuthorizedRep: '',
    loanFacility: '',
    loanPurpose: '',
    primaryRepaymentSource: '',
    businessEmploymentInfo: '',
    existingLoansObligations: '',
    residenceBusinessAddress: '',
    collateralSecurityDeclaration: '',
    comakerGuarantee: '',
  };
}

export type RequirementDoc = {
  key: string;
  status: RequirementDocStatus;
  aiNote: string;
  fileName: string | null;
  fileUrl: string | null;
  uploadedAt: string | null;
  uploadedBy: string | null;
  remarks: string;
  // Separate from `status` (the AI-assigned Verified/Needs Review/Missing
  // read) — this is the officer's own confirmation that they've looked at
  // the document, toggled independently via "Mark as Reviewed" in
  // RequirementDocRow. A document can be AI-verified but not yet
  // officer-reviewed, or vice versa.
  reviewed: boolean;
};

// Real estate (TCT/CCT title) or chattel (no title document — e.g. a
// vehicle or equipment) — the Collateral table/Assign Appraiser flow works
// the same either way, but the label and appraisal approach differ enough
// to track explicitly per entry rather than assuming every pledged item is
// titled real property.
export type AppraisalCollateralType = 'real-estate' | 'chattel' | 'machineries';

// One property/collateral pledged toward this application, identified by
// its collateral number (a TCT/CCT number for real estate; a plate/serial
// number for chattel — the field itself stays freeform text either way).
// Each carries its own full, independent copy of APPRAISAL_DOC_META's 8
// documents — a borrower with multiple pledged properties has one group
// per property, each tracked separately (see
// requirement-checklist-docs.ts's header comment for why these are NOT
// shared the way Working Visa/Statement of Account etc. are across Credit
// Investigation and Financial Evaluation).
export type AppraisalTctGroup = {
  id: string;
  tctNumber: string;
  collateralType: AppraisalCollateralType;
  documents: RequirementDoc[];
  // Points at the AppraisalReportBundle (below) this property has been
  // folded into, if any. null = not yet selected into any report — the
  // TCT table's checkbox is only selectable while this is null or while
  // it points at a bundle whose report is not yet submitted.
  reportId: string | null;
};

export type OutreachChannel = 'email' | 'whatsapp' | 'viber';

export type OutreachMessage = {
  id: string;
  channel: OutreachChannel;
  text: string;
  sentAt: string;
};

// A targeted "Request Document" send from the Collateral titles table —
// scoped to one TCT/CCT group and a specific subset of its APPRAISAL_DOC_META
// document keys, distinct from the page-level outreachMessages above (which
// send a single freeform message, not tied to a property or document list).
export type DocumentRequestMessage = {
  id: string;
  tctGroupId: string;
  documentKeys: string[];
  remarks: string;
  sentAt: string;
};

export type RequirementChecklist = {
  documents: RequirementDoc[];
  appraisalGroups: AppraisalTctGroup[];
  // Officer-declared "this application has no real-estate collateral" state
  // — when true, Appraisal's required documents are excluded entirely from
  // the header counter/Endorse gate/AI summary, instead of the default
  // assumption that every application has at least one pledged property.
  // Mutually exclusive with appraisalGroups in the UI (the toggle button is
  // blocked while any group exists) but not enforced at the type level.
  appraisalNotApplicable: boolean;
  collateralNotes: string;
  // Full history of "Request Documents" sends, shown in
  // RequestDocumentsDrawer's message list — a simulated outreach (no real
  // email/WhatsApp/Viber message is ever sent anywhere in this prototype).
  // The Requirement Checklist card's "Documents requested" banner derives
  // from this array's last entry rather than a separate snapshot field.
  outreachMessages: OutreachMessage[];
  // History of per-TCT "Request Document" sends from the Collateral titles
  // table (see DocumentRequestMessage above) — independent of
  // outreachMessages since each entry targets one property + a document list.
  documentRequests: DocumentRequestMessage[];
  endorsed: boolean;
  /**
   * Set by Sales Reject — same reason-dropdown + optional-remarks pattern as
   * `CreditChecking.decisionReason`/`CallReport.decisionReason`, combined
   * into one string. Was previously a "Return to Applicant" action
   * (`returnedToApplicant`/`returnReason`); renamed when that flow was
   * replaced to match Initial Credit Checking's Sales Reject.
   */
  rejected: boolean;
  decisionReason: string;
};

export type CiFeeStatus = 'not-requested' | 'pending-approval' | 'approved' | 'not-applicable';

export type CreditInvestigationDoc = RequirementDoc & {
  // Only set on ad-hoc officer-added rows (via "+ Add document"), which have
  // no fixed CreditInvestigationDocMeta entry to look up a label from.
  isCustom?: boolean;
  label?: string;
};

export type CiReport = {
  // Report type — manually picked by the officer; gates which sections
  // render in CiReportCard. '' means undecided.
  type: CiReportType;

  // Site visit
  visitDate: string;
  subjectAsOf: string; // rich text (HTML)

  // Spouse
  spouseNotes: string; // rich text (HTML)

  // Children
  children: CiChildEntry[];

  // Residence/Neighborhood — Permanent Address and Present Address, each
  // with its own Province/City/Barangay/Street Address/Address Type
  // (matching a reference tool's own two-column address form), plus
  // Length of Stay/Landmark/Remarks. `residencePermanentAddress` stays as
  // the one-time prefill source (a flattened string built from
  // personalInfo in ci-report-card.tsx) but is no longer directly
  // editable — Province/City/Barangay/Street Address replace it as the
  // actual fields the officer fills in. `presentSameAsPermanent` gates
  // the whole Present Address block: checked, Present mirrors Permanent
  // and its own fields are hidden; unchecked, it's independently filled.
  residencePermanentAddress: string; // retained for the one-time prefill only, see above
  residenceProvince: string;
  residenceCity: string;
  residenceBarangay: string;
  residenceStreetAddress: string;
  residenceAddressType: 'own' | 'rent' | 'rent-free' | '';
  residenceLengthOfStay: string;
  residenceLandmark: string;
  residenceRemarks: string;
  presentSameAsPermanent: boolean;
  presentProvince: string;
  presentCity: string;
  presentBarangay: string;
  presentStreetAddress: string;
  presentAddressType: 'own' | 'rent' | 'rent-free' | '';
  presentLengthOfStay: string;
  presentLandmark: string;
  presentRemarks: string;

  // Employment
  employmentStatus: string; // read-only display, sourced from financialInfo
  employmentType: 'direct' | 'agency' | 'self-employed' | '';
  employerName: string;
  position: string;
  employerAddress: string;
  employerTelNo: string;
  employerEmail: string;
  salary: string;
  annualIncome: string;
  lengthOfService: string;
  numberOfRegEmployees: string;
  numberOfContrEmployees: string;
  isUnionized: 'yes' | 'no' | '';
  secDtiRegNo: string;
  secDtiRegDate: string;
  secDtiExpDate: string;
  employmentRemarks: string;

  // Trade Checking
  suppliers: CiTradeEntry[];
  customers: CiTradeEntry[];

  // Assets
  assetsNotes: string; // rich text (HTML)

  // Other Source of Income
  otherIncomeSources: CiIncomeSourceEntry[];

  // Loan Purpose (required)
  loanPurposeNotes: string; // rich text (HTML)

  // Bank Verification
  bankAccounts: CiBankAccountEntry[];

  // Additional Documents (Consumer only) — its own card, below Comments;
  // an open-ended multi-file attachment list, same shape/pattern as the
  // Commercial branch's own commercialDocuments.
  consumerDocuments: CiConsumerDocumentEntry[];

  // Negative Record
  negativeRecordSourceNote: string;
  negativeRecordFinding: 'no-negative-findings-both-cmap-nfis' | 'negative-findings-found' | '';
  negativeRecordRemarks: string; // rich text (HTML)

  // Health and Habits
  healthAndHabitsNotes: string; // rich text (HTML)

  // Comments
  commentsNotes: string; // rich text (HTML)

  // Recommendation
  recommendation: 'proceed-as-requested' | 'proceed-with-conditions' | 'needs-additional-verification' | '';
  recommendationNotes: string;

  // Business profile (Commercial only)
  businessLineOfBusiness: string;
  businessAuthorizedCapitalStock: string;
  businessOwner: string;
  businessTerritory: string;
  businessRegularEmployees: string;
  businessContractualEmployees: string;

  // Location / Facilities (Commercial only) — its own card, below
  // Management and Ownership. locationOwned/equipmentOwned are each a
  // two-way checkbox pair (Owned/Rented, Owned/Leased), not free text —
  // the "how much" detail that used to live in
  // locationOwnRentDetails/equipmentLeasePrice is covered by the shared
  // facilitiesDescription rich-text field instead.
  premisesConstructionDescription: string;
  premisesAreaDescription: string;
  locationOwned: 'owned' | 'rented' | '';
  equipmentOwned: 'owned' | 'leased' | '';
  facilitiesDescription: string;

  // Trade Checking (Commercial only) — parallel to the existing
  // suppliers/customers: CiTradeEntry[] used by the Consumer branch.
  commercialSuppliers: CiCommercialTradeEntry[];
  commercialCustomers: CiCommercialTradeEntry[];

  // Management and Ownership (Commercial only)
  management: CiManagementEntry[];
  // Overrides financialInfo.businessType for the purpose of deciding
  // whether Board of Trustees (Cooperative) or Stockholders
  // (Corporation/Partnership) renders — '' means "use the application's
  // own businessType, unoverridden". Picked via the card header's "⋮"
  // menu.
  businessTypeOverride: 'cooperative' | 'corporation' | 'partnership' | '';
  trustees: CiTrusteeEntry[];
  stockholders: CiStockholderEntry[];

  // Bank Verification (Commercial only) — its own card, below Trade
  // Checking.
  commercialBankAccounts: CiCommercialBankAccountEntry[];

  // Additional Documents (Commercial only) — its own card, below
  // Comments; an open-ended multi-file attachment list.
  commercialDocuments: CiCommercialDocumentEntry[];

  // Transcript
  transcriptFileName: string | null;
  transcriptUploadedAt: string | null;

  // "Mark as Reviewed" on each report's page (an officer can do both
  // reports); null until marked. Revise clears it for that report.
  reviewed: Record<'commercial' | 'consumer', { at: string; by: string } | null>;
};

// Whether a bundle needs an Appraisal Fee at all, and its proposed amount
// if so — decided per bundle, at assign time (the Assign Appraiser
// modal's Yes/No question), not as one app-wide decision. `null` means
// not yet decided (only reachable defensively; the modal always resolves
// this before the bundle can be created in the normal flow).
export type FeeNeeded = 'yes' | 'no' | null;

// The single whole-application "batch" a set of per-bundle proposed fees
// travels through together — every bundle's fee is drafted individually
// at assign time, but they're only ever sent to the Head/approver as one
// combined request via "Submit Fees for Approval" once every pledged
// property has an appraiser (and therefore a fee decision) assigned.
// Declining resets every bundle's fee draft back to undecided so the
// officer re-proposes for all of them, not just one.
export type FeeApprovalStatus = 'not-submitted' | 'pending-approval' | 'approved' | 'declined';

export type AppraiserType = 'inhouse' | 'external';

// One uploaded Collateral Photo — same fileName/fileUrl/uploadedAt
// triplet shape every other single-file upload in this app uses, just an
// array entry instead of a single field, since a title can have more
// than one collateral photo. `label` is an optional, officer/appraiser-
// typed caption (e.g. "Side yard", "Garage") shown above the photo in a
// multi-photo gallery like the Attachment section's "Additional
// Attachment" — separate from fileName, which is the actual upload's
// filename and isn't user-editable.
export type CollateralPhoto = {
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
  label?: string;
};

// One row of a title's Lot Plotting bearings table (the "#, N/S, Degrees,
// E/W, Minutes, Distance(m)" table shown alongside the uploaded plot
// image) — e.g. "P1-2, N, 16, W, 30, 9". Purely descriptive input the
// officer/appraiser types in; this app does no real geocoding/surveying,
// so it has no effect on the uploaded Lot Plot Image — see
// docs/170-request-appraiser.md's "Fabricated Claims" section.
export type LotPlotLine = {
  id: string;
  label: string;
  northSouth: 'N' | 'S' | '';
  degrees: string;
  eastWest: 'E' | 'W' | '';
  minutes: string;
  distanceM: string;
};

export function createLotPlotLine(): LotPlotLine {
  return { id: crypto.randomUUID(), label: '', northSouth: '', degrees: '', eastWest: '', minutes: '', distanceM: '' };
}

// Per-title (TCT/OCT) land details inside an in-house Appraisal Report,
// one entry per AppraisalTctGroup covered by the bundle — mirrors the
// "LAND" / "BOUNDARIES" / "TECHNICAL SPECIFICATION" tables in the printed
// Appraisal Report (REM) PDF, which repeat once per title.
export type AppraisalReportLandTitle = {
  tctGroupId: string;
  fileType: string;
  titleNo: string;
  surveyNo: string;
  bookPageNo: string;
  titleRegistrationDate: string;
  titleRegistrationPlace: string;
  areaSize: string;
  lotNo: string;
  zonalValue: string;
  boundaries: string;
  technicalSpecification: string;
  // The bearings/distance table rows shown alongside the Lot Plot Image
  // upload below — see LotPlotLine above.
  lotPlotLines: LotPlotLine[];
  // Lot Plot Image — a plain photo upload (scanned title document,
  // plotted lot diagram, etc.), same MultiPhotoDropzone pattern as
  // CollateralPhoto's own shape. No geocoding/plotting service generates
  // this — the officer/appraiser uploads the image(s) directly.
  lotPlotPhotos: CollateralPhoto[];
};

function createAppraisalReportLandTitle(tctGroupId: string): AppraisalReportLandTitle {
  return {
    tctGroupId,
    fileType: '',
    titleNo: '',
    surveyNo: '',
    bookPageNo: '',
    titleRegistrationDate: '',
    titleRegistrationPlace: '',
    areaSize: '',
    lotNo: '',
    zonalValue: '',
    boundaries: '',
    technicalSpecification: '',
    // Seeds 3 blank bearing/distance rows up front — a lot plot almost
    // always has at least this many lines, so starting empty just made
    // the appraiser click "+ Add" 3 times before they could begin.
    lotPlotLines: [createLotPlotLine(), createLotPlotLine(), createLotPlotLine()],
    lotPlotPhotos: [],
  };
}

// One comparable-sale/valuation source in the "Basis of Valuation (Land)"
// section — the printed PDF lists several (BIR zonal valuation, plus
// several appraisers' own selling/bid price citations), each with its own
// Source/Location/Area Size/Price Type/Value, not a single set of fields.
export type BasisOfValuationComparable = {
  id: string;
  source: string;
  location: string;
  areaSize: string;
  priceType: string;
  zonalValue: string;
  value: string;
};

const CHATTEL_ACCESSORIES_LABELS = [
  'Air conditioning unit', 'Radio/Stereo', 'CD Player', 'ABS', 'Airbags',
  'Defogger', 'Mags', 'Spoiler', 'Tools/Warning Kit', 'Spare Tires',
];
const CHATTEL_POWER_FEATURES_LABELS = [
  'Door Lock', 'Steering', 'Windows', 'Side Mirror', 'Antenna',
];
const CHATTEL_GENERAL_CONDITION_LABELS = [
  'Engine', 'Chassis', 'Body', 'Doors', 'Glasses', 'Upholstery',
  'Tire/Wheel', 'Paint', 'Bumper',
];
const CHATTEL_INSTRUMENT_PANEL_LABELS = [
  'Instrument Panel', 'Head Light', 'Tail Light', 'Signal Light',
];

export function createAppraisalMarketSurveyEntry(): AppraisalMarketSurveyEntry {
  return {
    id: crypto.randomUUID(), source: '', date: '', type: '',
    generalCondition: '', sellingPrice: '',
  };
}

export function createAppraisalChattelReport(): AppraisalChattelReport {
  return {
    accountName: '', requestedBy: '', purposeOfReport: '', reportDate: '',
    eqptUnderApp: '', dateInspected: '', registeredOwner: '', address: '',
    make: '', mvfNo: '', series: '', crNo: '', typeOfBodyDenomination: '',
    registrationDate: '', yearModel: '', placeRegistered: '', color: '',
    chassisNumber: '', odometerReading: '', engineNo: '', plateNo: '', fuel: '',
    accessories: CHATTEL_ACCESSORIES_LABELS.map((label) => ({
      id: crypto.randomUUID(), label, checked: false, comments: '',
    })),
    powerFeatures: CHATTEL_POWER_FEATURES_LABELS.map((label) => ({
      id: crypto.randomUUID(), label, checked: false, comments: '',
    })),
    generalCondition: CHATTEL_GENERAL_CONDITION_LABELS.map((label) => ({
      id: crypto.randomUUID(), label, rating: '' as const, comments: '',
    })),
    instrumentPanelLighting: CHATTEL_INSTRUMENT_PANEL_LABELS.map((label) => ({
      id: crypto.randomUUID(), label, rating: '' as const,
    })),
    marketSurvey: [createAppraisalMarketSurveyEntry(), createAppraisalMarketSurveyEntry(), createAppraisalMarketSurveyEntry()],
    appraisedValue: '', loanablePercent: '', appraisedValueRoundOff: '',
    loanableAmount: '', encumbrancesRemarks: '',
    fileAttachments: [], uploadedAt: null,
  };
}

function createBasisOfValuationComparable(): BasisOfValuationComparable {
  return {
    id: crypto.randomUUID(),
    source: '',
    location: '',
    areaSize: '',
    priceType: '',
    zonalValue: '',
    value: '',
  };
}

// One "Improvement" building entry — the PDF's "Building 1" table,
// now repeatable so a report covering several structures on site
// (main house + garage, etc.) can list each one separately.
export type AppraisalImprovementEntry = {
  id: string;
  yearConstructed: string;
  construction: string;
  condition: string;
  estFloorArea: string;
};

export function createAppraisalImprovementEntry(): AppraisalImprovementEntry {
  return { id: crypto.randomUUID(), yearConstructed: '', construction: '', condition: '', estFloorArea: '' };
}

// One "Particular Description" entry — repeatable so a report can
// describe more than one unit/floor's finishes separately.
export type AppraisalParticularEntry = {
  id: string;
  floorLevel: string;
  interiorWallsPartitions: string;
  flooring: string;
  doorsWindows: string;
  ceilingRoofing: string;
};

export function createAppraisalParticularEntry(): AppraisalParticularEntry {
  return {
    id: crypto.randomUUID(),
    floorLevel: '',
    interiorWallsPartitions: '',
    flooring: '',
    doorsWindows: '',
    ceilingRoofing: '',
  };
}

// One "Conditions for acceptance of collateral" line item, in the
// Remarks / Additional Information section's own table.
export type AppraisalConditionEntry = {
  id: string;
  itemOfProperty: string;
  ref: string;
  marketable: string;
  constructionStatusPercent: string;
  depreciatedValue: string;
  appraisedValue: string;
};

export function createAppraisalConditionEntry(): AppraisalConditionEntry {
  return {
    id: crypto.randomUUID(),
    itemOfProperty: '',
    ref: '',
    marketable: '',
    constructionStatusPercent: '',
    depreciatedValue: '',
    appraisedValue: '',
  };
}

// Full in-house Appraisal Report — matches the printed "Appraisal Report
// (REM)" PDF section-by-section (LAND, ENCUMBRANCES/REMARKS, BOUNDARIES,
// TECHNICAL SPECIFICATION, SOURCE OR KIND OF UTILITIES, IMPROVEMENT /
// GENERAL CONSTRUCTION FEATURES, PARTICULAR DESCRIPTION, BASIS OF
// VALUATION (LAND), REMARKS/ADDITIONAL INFORMATION, the FMV/RCN valuation
// table, and the Prepared/Reviewed/Endorsed/Noted by signature chain).
// `landTitles` holds one entry per pledged property (AppraisalTctGroup)
// the bundle covers, since those sections repeat per TCT/OCT in the PDF —
// everything else is one shared set of fields for the whole report.
// External appraisers skip all of this and just upload a finished file
// (fileName/fileUrl/uploadedAt), same as before.
export type AppraisalReport = {
  dateReport: string;
  dateInspected: string;
  requestingOfficer: string;
  branch: string;

  // The PDF's own letterhead fields — Account Name/Address — distinct
  // from Registered Owner/Location of Property below (the title's own
  // registered name/address, which can differ from the borrower account).
  accountName: string;
  accountAddress: string;

  registeredOwner: string;
  locationOfProperty: string;
  landTitles: AppraisalReportLandTitle[];
  encumbrancesRemarks: string;

  streetFrontage: string;
  streetWidth: string;
  surfacing: string;
  averageDepth: string;
  approxShape: string;
  topography: string;
  neighborhood: string;
  presentUse: string;

  utilityPublicConveyance: string;
  utilityElectricity: string;
  utilityWater: string;
  utilityGasOthers: string;

  // The PDF's "Improvement" building table — now repeatable (was a single
  // flat record, "Building 1"); a report can describe several structures
  // on site (main house, garage, etc.) separately.
  improvements: AppraisalImprovementEntry[];

  generalConstructionFeatures: string;
  // Repeatable — was a single flat record; see AppraisalParticularEntry.
  particularDescriptions: AppraisalParticularEntry[];

  // Multiple comparable-sale sources — see BasisOfValuationComparable
  // above. Replaces the old single basisSource/basisLocation/basisAreaSize/
  // basisPriceType/basisSellingPrice fields.
  basisOfValuationComparables: BasisOfValuationComparable[];
  fairMarketValuePerSqm: string;
  fairMarketValueTotal: string;
  valuationRemarks: string;

  remarksAdditionalInfo: string;
  // "Conditions for acceptance of collateral" line items, in the Remarks
  // / Additional Information section.
  conditionsForAcceptance: AppraisalConditionEntry[];

  appraisedValue: string;
  roundedFigures: string;
  amountInWords: string;
  // "Appraisal summary" — Leasable Percent/Amount, alongside the
  // Appraised Value/Rounded Figures/Amount in Words fields above.
  leasablePercent: string;
  leasableAmount: string;

  // Generic "Attachment" gallery — any number of supporting photos for
  // the report as a whole, distinct from each title's own Collateral
  // Photos/Lot Plot Image.
  feeAttachments: CollateralPhoto[];

  // Required photo-angle checklist — Real Estate only. Each slot takes
  // exactly one photo (not a gallery like feeAttachments above), so the
  // appraiser can see at a glance which angles of the property are still
  // missing before submitting. Optional/nullable because an appraiser
  // may not have all 4 yet while still filling in the rest of the form.
  attachmentFrontPhoto: CollateralPhoto | null;
  attachmentLeftSidePhoto: CollateralPhoto | null;
  attachmentRightSidePhoto: CollateralPhoto | null;
  attachmentRearPhoto: CollateralPhoto | null;

  fileName: string | null;
  fileUrl: string | null;
  uploadedAt: string | null;
};

export type AppraisalChecklistItem = {
  id: string;
  label: string;
  checked: boolean;
  comments: string;
};

export type AppraisalConditionItem = {
  id: string;
  label: string;
  rating: '' | 'good' | 'bad';
  comments: string;
};

export type AppraisalFunctionItem = {
  id: string;
  label: string;
  rating: '' | 'functioning' | 'not-functioning';
};

export type AppraisalMarketSurveyEntry = {
  id: string;
  source: string;
  date: string;
  type: string;
  generalCondition: string;
  sellingPrice: string;
};

export type AppraisalChattelReport = {
  accountName: string;
  requestedBy: string;
  purposeOfReport: string;
  reportDate: string;
  eqptUnderApp: string;
  dateInspected: string;
  registeredOwner: string;
  address: string;

  make: string;
  mvfNo: string;
  series: string;
  crNo: string;
  typeOfBodyDenomination: string;
  registrationDate: string;
  yearModel: string;
  placeRegistered: string;
  color: string;
  chassisNumber: string;
  odometerReading: string;
  engineNo: string;
  plateNo: string;
  fuel: string;

  accessories: AppraisalChecklistItem[];
  powerFeatures: AppraisalChecklistItem[];
  generalCondition: AppraisalConditionItem[];
  instrumentPanelLighting: AppraisalFunctionItem[];

  marketSurvey: AppraisalMarketSurveyEntry[];

  appraisedValue: string;
  loanablePercent: string;
  appraisedValueRoundOff: string;
  loanableAmount: string;

  encumbrancesRemarks: string;

  fileAttachments: CollateralPhoto[];
  uploadedAt: string | null;
};

export type AppraisalMachineryEntry = {
  id: string;
  units: string;
  description: string;
  serialNo: string;
  acquisitionPricePhp: string;
  dateOfProformaInvoice: string;
  appraisedValueLessDepreciation: string;
};

export function createAppraisalMachineryEntry(): AppraisalMachineryEntry {
  return {
    id: crypto.randomUUID(), units: '', description: '', serialNo: '',
    acquisitionPricePhp: '', dateOfProformaInvoice: '',
    appraisedValueLessDepreciation: '',
  };
}

export type AppraisalMachineriesReport = {
  to: string;
  thru: string;
  from: string;
  dateReport: string;
  dateInspected: string;
  subject: string;
  descriptionOfEquipments: string;
  machineries: AppraisalMachineryEntry[];
  totalAppraisedValueRoundOff: string;
  loanablePercent: string;
  loanableAmount: string;
  qualificationRemarks: string;
  fileAttachments: CollateralPhoto[];
  uploadedAt: string | null;
};

export function createAppraisalMachineriesReport(): AppraisalMachineriesReport {
  return {
    to: 'Credit Committee',
    thru: '',
    from: 'Credit and Collection Department',
    dateReport: '', dateInspected: '', subject: '',
    descriptionOfEquipments: '',
    machineries: [createAppraisalMachineryEntry(), createAppraisalMachineryEntry(), createAppraisalMachineryEntry()],
    totalAppraisedValueRoundOff: '',
    loanablePercent: '', loanableAmount: '',
    qualificationRemarks: '',
    fileAttachments: [], uploadedAt: null,
  };
}

// One "Appraisal Report" the officer creates by selecting one or more
// pledged properties (AppraisalTctGroup) from the TCT table and assigning
// a single appraiser to that selection — tctGroupIds.length === 1 is a
// "single" report, 2+ is "consolidated", matching the source process
// diagram's "Prepare/upload document for Single/consolidated appraisal
// report" step. Replaces the old single whole-application
// Appraisal.appraiserType/Appraisal.report fields below.
export type AppraisalReportBundle = {
  id: string;
  tctGroupIds: string[];
  appraiserType: AppraiserType | null;
  // The specific person/company doing the appraisal, chosen from
  // APPRAISER_ROSTER — distinct from appraiserType (in-house/external),
  // which only says which path's form/dropzone renders below. null until
  // the officer picks one in the Assign Appraiser modal.
  appraiserName: string | null;
  targetCompletionDate: string | null;
  // Proposed at assign time (Assign Appraiser modal's Yes/No + fields) —
  // this bundle's own draft fee, independent of every other bundle's.
  // Locks once this bundle's own fee is submitted (feeApprovalStatus
  // !== 'not-submitted'); a decline resets these back to undecided.
  feeNeeded: FeeNeeded;
  feeAmount: string;
  feeDescription: string;
  feeRemarks: string;
  // Fee-approval fields — one decision PER BUNDLE (per appraiser
  // assignment), not one shared status for the whole application. Moved
  // down from Appraisal (which used to hold a single batch-level status
  // for every bundle at once) so two bundles on the same application can
  // be at different approval states — see
  // docs/170-request-appraiser.md (Appraisal Fee → Data model).
  // A `feeNeeded: 'no'` bundle keeps these fields (default
  // 'not-submitted') but is never shown on the Fee Approvals list — same
  // convention every `feeBundles = reportBundles.filter(b =>
  // b.feeNeeded === 'yes')` fee-total site already uses.
  feeApprovalStatus: FeeApprovalStatus;
  feeDeclineReason: string;
  feeSubmittedAt: string | null;
  feeApprovedAt: string | null;
  // This bundle's own payment record, once its own fee is approved — see
  // createEmptyPaymentDetails below. Moved down from Appraisal for the
  // same reason as the fee-approval fields above.
  feePayment: PaymentDetails;
  realEstateReport: AppraisalReport;
  chattelReport: AppraisalChattelReport;
  machineriesReport: AppraisalMachineriesReport;
};

// Sample roster for the "Assign to" picker in the Assign Appraiser modal —
// deliberately separate from application-list-view.tsx's OFFICER_ROSTER
// (loan officers), since an appraiser is a different role entirely.
export const APPRAISER_ROSTER = [
  'Ramon Dela Cruz (In-house)',
  'Liza Fernandez (In-house)',
  'Norte Appraisal Services',
  'PhilValue Appraisers Inc.',
  'Metro Realty Appraisal Group',
];

export type HeadApprovalStatus = 'pending' | 'approved' | 'declined';

// ----------------------------------------------------------------------
// Shared by CI Fee and Appraisal Fee — the officer-entered internal
// record of how an *approved* fee was actually paid/deposited (method,
// account, OR number, proof of deposit). Distinct from
// Appraisal.paymentReceivedAt, which is a simulated timestamp for the
// *client* having paid the appraisal fee via Sendit — that's a separate
// concept this record doesn't read or write. See docs/210-request-payments.md.
// ----------------------------------------------------------------------

export type PaymentMethod = 'cash' | 'check' | 'bank-transfer' | 'gcash';

export const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'check', label: 'Check' },
  { value: 'bank-transfer', label: 'Bank Transfer' },
  { value: 'gcash', label: 'GCash / E-wallet' },
];

// Fixed sample roster for the "Deposited To" picker — same convention as
// APPRAISER_ROSTER, no real bank/accounting integration in this prototype.
export const DEPOSITED_TO_ROSTER = ['BDO - Main Account', 'BPI - Main Account', 'Petty Cash'];

export type PaymentDetails = {
  paymentMethod: PaymentMethod | null;
  depositedTo: string | null;
  orNumber: string;
  orDate: string;
  attachmentFileName: string | null;
  attachmentFileUrl: string | null;
  remarks: string;
  // Submit Payment (Fee Approvals, 2026-11-26): stamped when the officer submits the payment
  // for verification; null = not submitted yet.
  submittedAt?: string | null;
  submittedBy?: string | null;
  // Stamped by Verify Payment (Payment Verification); null means not verified yet.
  paidAt: string | null;
};

/** A fee's payment, once approved: Pending Payment → For Verification (submitted) → Paid (verified). */
export type PaymentStatus = 'for-payment' | 'for-verification' | 'paid';
export function paymentStatus(payment: PaymentDetails): PaymentStatus {
  if (payment.paidAt) return 'paid';
  return payment.submittedAt ? 'for-verification' : 'for-payment';
}
export const PAYMENT_STATUS_COPY: Record<PaymentStatus, { label: string; tone: 'neutral' | 'info' | 'success' }> = {
  // Approved, waiting for the payment (Submit Payment) — 2026-11-26; grey, apart from For
  // Approval's amber.
  'for-payment': { label: 'Pending Payment', tone: 'neutral' },
  'for-verification': { label: 'For Verification', tone: 'info' },
  paid: { label: 'Paid', tone: 'success' },
};

export function createEmptyPaymentDetails(): PaymentDetails {
  return {
    paymentMethod: null,
    depositedTo: null,
    orNumber: '',
    orDate: '',
    attachmentFileName: null,
    attachmentFileUrl: null,
    remarks: '',
    submittedAt: null,
    submittedBy: null,
    paidAt: null,
  };
}

export type Appraisal = {
  // Fee approval/payment used to live here as one shared batch status —
  // moved down onto AppraisalReportBundle itself (feeApprovalStatus,
  // feeDeclineReason, feeSubmittedAt, feeApprovedAt, feePayment) so each
  // bundle (appraiser assignment) has its own independent decision. See
  // docs/170-request-appraiser.md (Appraisal Fee → Data model).
  //
  // clientNotifiedAt/sentToOdooAt/paymentReceivedAt deliberately stay
  // here, whole-application — the simulated Sendit/Odoo client-advisory
  // step has no natural per-bundle framing and applies once per
  // application regardless of how many separate appraiser
  // assignments/fees it has.
  clientNotifiedAt: string | null;
  sentToOdooAt: string | null;
  paymentReceivedAt: string | null;
  reportBundles: AppraisalReportBundle[];
  headApprovalStatus: HeadApprovalStatus;
  headApprovalDeclineReason: string;
  passed: boolean | null;
  failReason: string;
};

export type CreditInvestigation = {
  documents: CreditInvestigationDoc[];
  // Independent outreach history from Requirement Checklist's — this page
  // has its own "Request Documents" drawer/history.
  outreachMessages: OutreachMessage[];
  ciFeeStatus: CiFeeStatus;
  ciFeeAmount: string;
  ciFeeAmountDescription: string;
  ciFeeRemarks: string;
  // Set when a pending CI Fee request is declined on the Credit
  // Investigation - Fee Approval screen (src/sections/admin/ci-fee-approval-view.tsx) — declining resets
  // ciFeeStatus back to 'not-requested' (same re-entry point as a fresh
  // application) but keeps this reason on record, same convention as
  // decisionReason below.
  ciFeeDeclineReason: string;
  // Stamped the moment ciFeeStatus becomes 'pending-approval' (a fresh
  // request or a re-submission after decline) — added alongside the
  // Payment page (docs/210-request-payments.md), which needs a "Requested On" date for
  // CI Fee rows the same way Appraisal Fee already has feeSubmittedAt.
  ciFeeSubmittedAt: string | null;
  // Stamped the moment ciFeeStatus becomes 'approved' — added alongside
  // the Payment page (docs/210-request-payments.md), which needs an "Approved On" date
  // for CI Fee rows the same way Appraisal Fee already has feeApprovedAt.
  ciFeeApprovedAt: string | null;
  // The LMS's own internal payment record for this CI Fee — see
  // Appraisal.feePayment above for the shared shape/rationale.
  ciFeePayment: PaymentDetails;
  report: CiReport;
  decision: CreditCheckDecision;
  decisionReason: string;
};

// One row of an "other loan" the borrower is already servicing, entered on
// the Financial Evaluation page's Cash Flow Statement — feeds into "Total of
// Other Loans," which reduces Income Available for Debt Service and adds to
// the Debt Service Ratio numerator. Deliberately just a lender name +
// monthly amortization per column, not a full loan detail (principal/rate/
// term) — this is an existing obligation being disclosed, not something
// this app computes an amortization schedule for.
export type CashFlowOtherLoan = {
  id: string;
  lender: string;
  monthlyAmortizationCombined: string;
  monthlyAmortizationBorrowerOnly: string;
};

export type CashFlowComputationType = 'add-on' | 'diminishing';

// Financial Evaluation's Cash Flow Statement — a Combined/Borrower Only
// two-column form computing Total Income, Total Expenses, Income Available
// for Debt Service, Monthly Amortization (on the Proposed Amount, via
// `computationType`), Net Income, and Debt Service Ratio. See
// src/sections/admin/cash-flow-statement.ts for the derivation formulas
// (kept as pure functions, not stored) and docs/ADMIN_FINANCIAL_EVALUATION.md.
export type CashFlowStatement = {
  computationType: CashFlowComputationType;
  fixedIncomeCombined: string;
  fixedIncomeBorrowerOnly: string;
  variableIncomeCombined: string;
  variableIncomeBorrowerOnly: string;
  otherIncomeCombined: string;
  otherIncomeBorrowerOnly: string;
  lessDeductionsCombined: string;
  lessDeductionsBorrowerOnly: string;
  fixedExpenseCombined: string;
  fixedExpenseBorrowerOnly: string;
  utilitiesCombined: string;
  utilitiesBorrowerOnly: string;
  transportCombined: string;
  transportBorrowerOnly: string;
  otherExpenseCombined: string;
  otherExpenseBorrowerOnly: string;
  miscExpensesCombined: string;
  miscExpensesBorrowerOnly: string;
  adjustedExpensePercentCombined: string;
  adjustedExpensePercentBorrowerOnly: string;
  otherLoans: CashFlowOtherLoan[];
  // Annual rate (%); Term in months — see cash-flow-statement.ts for the
  // monthly-amortization formula's unit conversion.
  principalCombined: string;
  principalBorrowerOnly: string;
  interestRateCombined: string;
  interestRateBorrowerOnly: string;
  termCombined: string;
  termBorrowerOnly: string;
  // Set by "Save Record" — null until the officer has saved at least once.
  savedAt: string | null;
  // Financial Evaluation's own Proceed/Disapprove decision — same shape as
  // creditInvestigation.decision/decisionReason. Proceed routes to Credit
  // Scoring (paths.admin.creditScoring); Disapprove routes back to
  // Reconsideration with a required reason, same destination every other
  // disapprove path in this pipeline uses.
  decision: CreditCheckDecision;
  decisionReason: string;
};

// ----------------------------------------------------------------------
// Financial Evaluation's Bank Statement card — the officer records each of
// the applicant's bank statements (depository bank, account, month range),
// with inline-editable Deposit and Account Daily Balance rows. All derived
// values (total deposits, average daily balance) are computed at render time
// in bank-statement.ts — nothing derived is stored. Data-entry only.
// ----------------------------------------------------------------------
export type BankStatementDeposit = {
  id: string;
  date: string; // 'yyyy-mm-dd', free-text like every other input in this app
  amount: string; // numeric string
};

export type BankStatementDailyBalance = {
  id: string;
  periodFrom: string; // 'yyyy-mm-dd'
  periodTo: string; // 'yyyy-mm-dd'
  balance: string; // numeric string
};

export type BankStatement = {
  id: string;
  // Upload row — filename + timestamp only, same shape and scope as CI
  // Report's transcriptFileName/transcriptUploadedAt (ci-report-card.tsx):
  // no fileData is kept, no "View" action, since the point of uploading is
  // only to trigger the auto-fill below, not to retain the file itself.
  // Uploading simulates an extraction with deterministic sample values
  // (see addBankStatementFile) — not a real OCR/parse, consistent with
  // every other "AI" feature in this app.
  statementFileName: string | null;
  statementUploadedAt: string | null; // ISO
  depositoryBank: string;
  accountName: string;
  accountNumber: string;
  monthFrom: string; // 'January'..'December', '' = unset
  monthTo: string;
  deposits: BankStatementDeposit[];
  dailyBalances: BankStatementDailyBalance[];
};

// ----------------------------------------------------------------------
// Financial Evaluation's Financial Summary card — a workspace for the three
// legacy sub-tools (Financial Statement, Bank Loans, Financial Highlights).
// Each row opens a deep data-entry form (Manage) and an on-screen report
// view (View). All report figures are pure client-side arithmetic
// (financial-summary-calcs.ts) — nothing derived is stored. No XLS/PDF
// export. The card itself holds no state — the three sub-tool slots below do.
// ----------------------------------------------------------------------

// The fixed period set every Financial Summary sub-tool works across.
export const FINANCIAL_PERIODS = ['2024', '2025', '2026', 'interim', 'projected'] as const;
export type FinancialPeriod = (typeof FINANCIAL_PERIODS)[number];
export const FINANCIAL_PERIOD_LABELS: Record<FinancialPeriod, string> = {
  '2024': '2024',
  '2025': '2025',
  '2026': '2026',
  interim: 'Interim',
  projected: 'Projected',
};

// --- Financial Statement (sub-tool 1) — one record per period. Every value
// is a free-text numeric string (blank/garbage → 0 for arithmetic).
/** One Balance Sheet line item — a labelled amount inside a category. */
// The Balance Sheet is the fixed set of predefined rows in
// src/sections/admin/financial-statement-model.ts (2026-10-28 reference
// form), one value per row per period.
export type { BalanceSheetCategory, BalanceSheetRowKey, BalanceSheetValues } from 'src/sections/admin/financial-statement-model';

export type FinancialStatementPeriod = {
  grossSales: string;
  salesReturns: string; // legacy has no separate field — kept for Net Sales math, defaults ''
  costOfGoodsSold: string;
  operatingExpenses: string;
  otherIncomeExpense: string; // signed — negatives allowed
  interestExpense: string;
  provisionForTaxes: string;
  depreciation: string; // feeds real EBITDA (operating income + depreciation)
  balanceSheet: BalanceSheetValues;
  // No longer read by the Manage UI (2026-10-21: Financial Statement shows
  // every period's Income Statement + Balance Sheet inline, nothing to
  // step through) — kept on the stored shape so existing saved sessions /
  // sample data still hydrate without a migration.
  balanceSheetSaved: boolean;
};
export type FinancialStatement = Record<FinancialPeriod, FinancialStatementPeriod>;

/** Income-statement string fields only — the Balance Sheet lives in `balanceSheet`. */
export type FinancialStatementField =
  | 'grossSales'
  | 'salesReturns'
  | 'costOfGoodsSold'
  | 'operatingExpenses'
  | 'otherIncomeExpense'
  | 'interestExpense'
  | 'provisionForTaxes'
  | 'depreciation';

// --- Bank Loans (sub-tool 2)
export type BankLoanRow = {
  id: string;
  institution: string;
  facility: string;
  approvedAmount: string;
  amountPreviousYear: string;
  amountOutstanding: string;
  balanceAsOfDate: string; // 'yyyy-mm-dd'
  projectionAmount: string;
  security: string;
  dateGranted: string; // 'yyyy-mm-dd'
  expiry: string; // 'yyyy-mm-dd'
  term: string; // months
  interestRate: string; // %
  principalPaid: string;
  paymentHandling: string;
  principalAmortizationPerMonth: string;
  interestAmortizationPerMonth: string;
  principalPaymentAsOf: string; // "Payment as of Date" group
  interestPaymentAsOf: string; // "Payment as of Date" group
  projectedPrincipalPaymentDec: string; // "Payment Projected" group
  projectedInterestDec: string; // "Payment Projected" group
};
export type PgfcProposedLoan = {
  projectionAmount: string;
  interestRate: string; // %
  principalPaymentAsOfDate: string; // 'yyyy-mm-dd'
  interestPaymentAsOfDate: string; // 'yyyy-mm-dd'
  projectedPrincipalPaymentDec: string;
  projectedInterestDec: string;
};
export type BankLoans = {
  bankRows: BankLoanRow[];
  pgfcRows: BankLoanRow[];
  proposed: PgfcProposedLoan;
};
export type BankLoanKind = 'bank' | 'pgfc';

// --- Financial Highlights (sub-tool 3) — the officer-typed fields; the rest
// of the table is derived from FinancialStatement at render time.
export type FinancialHighlightsPeriod = {
  daysInventory: string;
  daysReceivable: string;
  daysPayable: string;
  ebitda: string;
  totalLoans: string;
  annualDebtService: string;
  rating: string; // free text
  adjustedRate: string; // %
};
export type FinancialHighlights = Record<FinancialPeriod, FinancialHighlightsPeriod>;
export type FinancialHighlightsField = keyof FinancialHighlightsPeriod;

// --- Additional Financial Files — free-form supporting documents the
// officer uploads on the Financial Evaluation page beyond the fixed
// Document Checklist (data URL, prototype convention — no parsing).
export type AdditionalFinancialFile = {
  id: string;
  fileName: string;
  fileData: string;
  remarks: string;
  uploadedAt: string; // ISO
};

export type ReviewStep =
  | 'creditChecking'
  | 'reconsideration'
  | 'callReport'
  | 'requirementChecklist'
  | 'creditInvestigation'
  | 'appraisal'
  | 'financialEvaluation'
  | 'creditScoring'
  | 'creditApproval'
  | 'presentation'
  | 'reviewsApproval'
  | 'legal';

export type StepTimestamps = Partial<Record<ReviewStep, string>>;

export type NegativeListEntry = {
  email: string;
  name: string;
  reason: string;
  recordedAt: string;
  /** Where in the process (2026-12-10); missing on older entries — Reconsideration, then the only one. */
  process?: NegativeListProcess;
  /** The decision that put them here, e.g. "Disapproved", "Client Declined". */
  outcome?: string;
  recordedBy?: string | null;
  /** Fill with Sample Data on the Negative List. */
  sample?: boolean;
};

export type ApplicationReview = {
  creditChecking: CreditChecking;
  cibiForm: CibiForm;
  loandexFiles: BureauReportFile[];
  cicFiles: BureauReportFile[];
  cmapFiles: BureauReportFile[];
  nfisBapFiles: BureauReportFile[];
  pgfcExposureFiles: BureauReportFile[];
  reconsideration: Reconsideration;
  negativeCreditReport: NegativeCreditReport;
  callReport: CallReport;
  requirementChecklist: RequirementChecklist;
  creditInvestigation: CreditInvestigation;
  appraisal: Appraisal;
  cashFlowStatement: CashFlowStatement;
  bankStatements: BankStatement[];
  financialStatement: FinancialStatement;
  financialStatementDetails: FinancialStatementDetails;
  bankLoans: BankLoans;
  financialHighlights: FinancialHighlights;
  financialHighlightsRemarks: string; // Tiptap HTML
  // Financial Summary's 4th work product — the analyst's inputs only (financial-overview-state.ts).
  financialEvaluationOverview: FinancialEvaluationOverview;
  additionalFinancialFiles: AdditionalFinancialFile[];
  creditScoring: CreditScoringDraft;
  // Officer inputs + final decision of the Credit Approval report.
  creditApproval: CreditApprovalDraft;
  // The presentation to the committee after the Credit Approval (docs/215-presentation.md).
  presentation: PresentationDraft;
  // Collateral amendments and the Approval Letter — after the Presentation (docs/218-reviews-and-approval.md).
  reviewsApproval: ReviewsApprovalDraft;
  // The legal documents and the legal team's decision, after Reviews and Approval (docs/220-legal.md).
  legal: LegalDraft;
  // Loan Processing → Loan Availment: the Processing Slip, after the client Accepts (docs/260-loan-availment.md).
  loanAvailment: LoanAvailmentDraft;
  // Loan Processing → Amortization Schedule (docs/260-loan-availment.md § Amortization Schedule).
  amortization: AmortizationDraft;
  // Loan Processing → PN & Disclosure (docs/260-loan-availment.md § PN & Disclosure, 2026-12-16).
  pnDisclosure: PnDisclosureDraft;
  /** Request Release (2026-12-29) — the Request for Loan Release; Check → Note → Approve. */
  releaseRequest: ReleaseRequestDraft;
  // Per-report approvals for Financial Statement / Financial Highlights /
  // Cash Flow Statement (Request → Report Approvals) — see
  // src/sections/admin/financial-report-approvals.ts.
  financialReportApprovals: FinancialReportApprovals;
  stepTimestamps: StepTimestamps;
  /** When each step was completed — see src/auth/step-completion.ts. */
  stepCompletedAt: StepTimestamps;
  decisionHistory: DecisionHistoryEntry[];
  /** The per-application file — src/sections/admin/application-profile. */
  applicationProfile: ApplicationProfile;
  borrowerProfile: BorrowerProfile;
};

type AdminState = {
  adminUser: AdminUser | null;
  review: ApplicationReview;
  negativeList: NegativeListEntry[];
};

type AdminContextValue = AdminState & {
  hydrated: boolean;
  setAdminUser: (user: AdminUser) => void;
  setCreditChecking: (data: Partial<CreditChecking>) => void;
  setCibiForm: (data: Partial<CibiForm>) => void;
  /** Append one or more uploaded report files to a bureau; each new file is
   * seeded with 2–3 canned sample rows of that bureau's row type. */
  addBureauReportFiles: (kind: BureauFileKind, files: Array<{ fileName: string; fileData: string }>) => void;
  /** Swap a file's document, discarding its old sample rows and seeding fresh
   * ones (a replaced file is treated as a new document). */
  replaceBureauReportFile: (
    kind: BureauFileKind,
    id: string,
    file: { fileName: string; fileData: string }
  ) => void;
  /** Remove one uploaded file (and its seeded rows) from a bureau. */
  removeBureauReportFile: (kind: BureauFileKind, id: string) => void;
  /**
   * The six per-bureau results-table row arrays, flattened across every
   * uploaded file for that bureau. This is what `initial-credit-checking-risk.ts`
   * and `CreditCheckingResultModal` consume — they never see the per-file
   * shape. Recomputed (memoized) whenever any bureau's file array changes.
   */
  bureauResultRows: {
    cmapCases: CmapCase[];
    bapNfisRecords: BapNfisRecord[];
    cibiResults: CibiResult[];
    cicContracts: CicContract[];
    loandexRecords: LoandexRecord[];
    pgfcExposureRecords: PgfcExposureRecord[];
  };
  setReconsideration: (data: Partial<Reconsideration>) => void;
  addDecisionHistory: (entry: Omit<DecisionHistoryEntry, 'id' | 'at'>) => void;
  setApplicationProfile: (update: (profile: ApplicationProfile) => ApplicationProfile) => void;
  setBorrowerProfile: (data: Partial<BorrowerProfile>) => void;
  /** Replaces the whole history (e.g. sample data in / out). */
  setDecisionHistory: (update: (entries: DecisionHistoryEntry[]) => DecisionHistoryEntry[]) => void;
  setNegativeCreditReport: (
    data: Partial<Pick<NegativeCreditReport, 'thru' | 'negativeRecordText' | 'recommendationRemarks' | 'submitted'>>
  ) => void;
  addNegativeReportEntry: (listKey: NegativeReportEntryListKey, seedLabel?: string) => void;
  updateNegativeReportEntry: (
    listKey: NegativeReportEntryListKey,
    id: string,
    data: Partial<NegativeReportEntry>
  ) => void;
  removeNegativeReportEntry: (listKey: NegativeReportEntryListKey, id: string) => void;
  resetNegativeCreditReport: () => void;
  setCallReport: (data: Partial<CallReport>) => void;
  addExistingLoanRow: () => void;
  updateExistingLoanRow: (id: string, data: Partial<ExistingLoanRow>) => void;
  removeExistingLoanRow: (id: string) => void;
  addCallReportComaker: () => void;
  updateCallReportComaker: (id: string, data: Partial<CallReportComakerChange>) => void;
  removeCallReportComaker: (id: string) => void;
  /** Replace the whole co-maker list — PN & Disclosure's Edit Promissory Note saves into it (2026-12-28). */
  setCallReportComakerList: (list: CallReportComaker[]) => void;
  setRequirementChecklist: (data: Partial<RequirementChecklist>) => void;
  addAppraisalGroup: (tctNumber: string, collateralType?: AppraisalCollateralType) => void;
  removeAppraisalGroup: (groupId: string) => void;
  updateAppraisalGroupDoc: (groupId: string, docKey: string, data: Partial<RequirementDoc>) => void;
  addOutreachMessage: (message: { channel: OutreachChannel; text: string }) => void;
  addDocumentRequestMessage: (message: { tctGroupId: string; documentKeys: string[]; remarks: string }) => void;
  setCreditInvestigation: (data: Partial<CreditInvestigation>) => void;
  setCiReport: (data: Partial<CiReport>) => void;
  setAppraisal: (data: Partial<Appraisal>) => void;
  setCashFlowStatement: (data: Partial<CashFlowStatement>) => void;
  /** Filled-in report → 'pending-approval' (Request → Report Approvals). */
  submitFinancialReportForApproval: (part: FinancialReportPart) => void;
  approveFinancialReport: (part: FinancialReportPart, approverName: string) => void;
  declineFinancialReport: (part: FinancialReportPart, reason: string) => void;
  /** Back to 'not-submitted' — called after the report's data is edited. */
  resetFinancialReportApproval: (part: FinancialReportPart) => void;
  addCashFlowOtherLoan: () => void;
  removeCashFlowOtherLoan: (id: string) => void;
  updateCashFlowOtherLoan: (id: string, data: Partial<CashFlowOtherLoan>) => void;
  // Financial Evaluation → Bank Statement card. The card generates the id
  // for a new statement (crypto.randomUUID()) and passes it in, so it can
  // open its drawer on that id without the setter returning anything.
  addBankStatement: (id: string) => void;
  updateBankStatement: (
    id: string,
    data: Partial<
      Omit<
        BankStatement,
        'id' | 'deposits' | 'dailyBalances' | 'statementFileName' | 'statementUploadedAt'
      >
    >
  ) => void;
  removeBankStatement: (id: string) => void;
  addBankStatementDeposit: (id: string) => void;
  updateBankStatementDeposit: (
    id: string,
    depositId: string,
    data: Partial<Omit<BankStatementDeposit, 'id'>>
  ) => void;
  removeBankStatementDeposit: (id: string, depositId: string) => void;
  addBankStatementDailyBalance: (id: string) => void;
  updateBankStatementDailyBalance: (
    id: string,
    balanceId: string,
    data: Partial<Omit<BankStatementDailyBalance, 'id'>>
  ) => void;
  removeBankStatementDailyBalance: (id: string, balanceId: string) => void;
  /** Records the uploaded bank statement's filename + timestamp and, when
   * the statement's own fields are still blank, auto-fills them with the
   * same deterministic sample values "Fill with Sample Data" uses —
   * simulating an extraction, consistent with every other "AI" feature in
   * this app (no real OCR/parsing). Never overwrites fields the officer
   * already filled in by hand. Same shape as CI Report's own
   * transcriptFileName/transcriptUploadedAt upload. */
  uploadBankStatementFile: (id: string, fileName: string) => void;
  removeBankStatementFile: (id: string) => void;
  /** Dev/QA: fill every Financial Evaluation workspace with sample data —
   * one bank statement, the Cash Flow Statement, the Financial Statement (all
   * 5 periods), Bank Loans, and Financial Highlights. */
  fillFinancialEvaluationSample: () => void;
  /** Sample data only in the Financial Evaluation parts that are still blank (the Reports page's preview). */
  fillFinancialEvaluationGaps: () => void;
  /** Dev/QA: reset all of the above to their empty defaults. */
  clearFinancialEvaluationSample: () => void;
  setFinancialStatementField: (
    period: FinancialPeriod,
    field: FinancialStatementField,
    value: string
  ) => void;
  markFinancialStatementBalanceSheetSaved: (period: FinancialPeriod) => void;
  /** One fixed Balance Sheet row's value for a period ('' clears it). */
  setBalanceSheetValue: (period: FinancialPeriod, key: BalanceSheetRowKey, value: string) => void;
  setFinancialStatementDetails: (data: Partial<FinancialStatementDetails>) => void;
  // `data` pre-fills the new row.
  addBankLoanRow: (kind: BankLoanKind, data?: Partial<Omit<BankLoanRow, 'id'>>) => void;
  updateBankLoanRow: (kind: BankLoanKind, id: string, data: Partial<Omit<BankLoanRow, 'id'>>) => void;
  removeBankLoanRow: (kind: BankLoanKind, id: string) => void;
  setPgfcProposedLoan: (data: Partial<PgfcProposedLoan>) => void;
  setFinancialHighlightsField: (
    period: FinancialPeriod,
    field: FinancialHighlightsField,
    value: string
  ) => void;
  setFinancialHighlightsRemarks: (value: string) => void;
  /** Updates the Financial Evaluation Overview (functional, like setState). */
  setFinancialEvaluationOverview: (update: (overview: FinancialEvaluationOverview) => FinancialEvaluationOverview) => void;
  addAdditionalFinancialFiles: (files: Array<{ fileName: string; fileData: string }>) => void;
  updateAdditionalFinancialFile: (id: string, data: Partial<Pick<AdditionalFinancialFile, 'remarks'>>) => void;
  removeAdditionalFinancialFile: (id: string) => void;
  setCreditScoringProfile: (data: Partial<CreditScoringProfile>) => void;
  setCreditScoringRedFlag: (id: string, data: Partial<Omit<CreditScoringRedFlagAnswer, 'id'>>) => void;
  setCreditScoringCriterion: (id: CreditScoringCriterionId, data: Partial<CreditScoringCriterionEntry>) => void;
  setCreditScoringOverlay: (id: string, data: Partial<Omit<CreditScoringOverlayAnswer, 'id'>>) => void;
  setCreditScoringFinalAssessment: (data: Partial<CreditScoringFinalAssessment>) => void;
  reloadCreditScoringFromSource: (draft: CreditScoringDraft) => void;
  fillCreditScoringSample: () => void;
  clearCreditScoringSample: () => void;
  submitCreditScoringForApproval: (snapshot: CreditScoringReportSnapshot) => void;
  // Report Approvals decision on the submitted scorecard.
  approveCreditScoring: (approverName: string) => void;
  declineCreditScoring: (reason: string) => void;
  // Credit Approval — the officer submits for review (inputs lock); the
  // decision is made in Report Approvals. Returned / Declined reopen it.
  setCreditApproval: (data: Partial<CreditApprovalDraft>) => void;
  submitCreditApproval: (snapshot: CreditApprovalSnapshot) => void;
  decideCreditApproval: (decision: CreditApprovalDecision, remarks: string, decidedBy: string) => void;
  /** The sample Facility follows the application's loan type. */
  fillCreditApprovalSample: (loanType?: 'business' | 'personal' | null, collateralIds?: string[]) => void;
  clearCreditApprovalSample: () => void;
  // Presentation — the manager prepares it and marks it presented; the
  // required committee's present attendees vote (no outcome rule yet).
  setPresentation: (data: Partial<PresentationDraft>) => void;
  setPresentationAttendee: (committee: Committee, id: string, data: Partial<PresentationAttendee>) => void;
  addPresentationAttendee: (committee: Committee, name: string, position: string) => void;
  removePresentationAttendee: (committee: Committee, id: string) => void;
  votePresentation: (committee: Committee, id: string, vote: AttendeeVote, remarks: string) => void;
  fillPresentationSample: (officer: string | null) => void;
  /** The sample plus every attendee present and voted (one declined). */
  fillPresentationSampleVotes: (officer: string | null) => void;
  clearPresentationSample: () => void;
  /** Proceed (2026-12-10) — the attendees are set; the vote opens. */
  sendPresentationToVote: (by: string | null) => void;
  /** The process views' auto-fill (2026-12-10): opening a later view finishes the steps before it
   * (sent to the vote → the remaining votes Approved, votes cast kept → the Legal Notes submitted).
   * Nothing once the result is recorded. */
  completePresentationThrough: (target: 'voting' | 'legal-notes' | 'result', officer: string | null) => void;
  /** Submit the Legal Notes (2026-12-10) — once every attendee voted; Minutes & Directives and the
   * Result open. */
  submitPresentationLegalNotes: (by: string | null) => void;
  /** The Result (2026-12-10), the Admin / AO's: Approved, Disapproved or Deferred (both need the
   * reason). */
  decidePresentation: (decision: 'approved' | 'disapproved' | 'deferred', remarks: string, by: string | null) => void;
  /** After Deferred: Requirement Checklist / Credit Approval (the Credit Approval goes back as
   * Returned and the Presentation starts over) or the Negative List (ends). */
  deferPresentationTo: (action: 'requirement-checklist' | 'credit-approval' | 'negative-list', by: string | null) => void;
  // Reviews and Approval (docs/218-reviews-and-approval.md): collateral amendments and the
  // Approval Letter (the shared generator's steps, like the Legal documents).
  addCollateralAmendment: (entry: Pick<CollateralAmendment, 'type' | 'refNo' | 'marketValue' | 'location' | 'locationParts'>, by: string | null) => void;
  updateCollateralAmendment: (id: string, entry: Pick<CollateralAmendment, 'type' | 'refNo' | 'marketValue' | 'location' | 'locationParts'>) => void;
  removeCollateralAmendment: (id: string) => void;
  /** Proceed to Legal (the client accepted, the letter signed) / Approved – Not Availed (a reason). */
  decideReviewsApproval: (decision: 'proceed-legal' | 'not-availed', remarks: string, by: string | null) => void;
  /** Accepted, Deferred (a reason) or Declined (a reason — settles the step; the page adds the
   * client to the Negative List); '' clears it. */
  respondReviewsApprovalClient: (response: ClientResponse, remarks: string, by: string | null) => void;
  /** The Memorandum Approval's form — until it is endorsed. */
  setReviewsApprovalMemorandum: (fields: Partial<MemorandumFields>) => void;
  /** Legal View (2026-12-10): Legal's edits to the Approval Letter (Account Name, Address, Terms and
   * Conditions) — until the step is settled; `null` puts back the auto-filled values. */
  setReviewsApprovalLetterFields: (fields: Record<string, string> | null) => void;
  /** Loan Availment's Processing Slip (2026-12-11): the first edit stamps Date of Request and Prepared By. */
  setLoanAvailment: (fields: Partial<LoanAvailmentDraft>, by: string | null) => void;
  /** Submit the Processing Slip (2026-12-14) — once every required field is in; then it is locked. */
  submitLoanAvailment: (by: string | null) => void;
  /** Fill / Remove Sample Data (floating settings) for the Processing Slip. */
  fillLoanAvailmentSample: (source: { amount: string; rate: string; term: string }, officer: string | null) => void;
  clearLoanAvailmentSample: () => void;
  /** Amortization Schedule (2026-12-14): fields and the (edited) schedule; the first edit stamps Prepared By. */
  setAmortization: (fields: Partial<AmortizationDraft>, by: string | null) => void;
  /** The schedule, generated / regenerated on its own (2026-12-14) — doesn't mark the page started. */
  syncAmortizationSchedule: (schedule: AmortizationDraft['schedule']) => void;
  /** Submit the Amortization Schedule — the page checks it is complete; then it is locked. */
  submitAmortization: (by: string | null) => void;
  fillAmortizationSample: (defaults: AmortizationDefaults, officer: string | null) => void;
  clearAmortizationSample: () => void;
  /** PN & Disclosure (2026-12-16): the Loan Purpose and signatories; the first edit stamps Prepared By. */
  setPnDisclosure: (fields: Partial<PnDisclosureDraft>, by: string | null) => void;
  /** Submit both documents — one Check → Approve. */
  submitPnDisclosure: (by: string | null) => void;
  /** Fill with Sample Data — also fills the Amortization Schedule when the officer hasn't started one,
   * so no figure on the page is blank. */
  fillPnDisclosureSample: (amortizationDefaults: AmortizationDefaults, officer: string | null) => void;
  clearPnDisclosureSample: () => void;
  /** Request Release (2026-12-29): the officer's inputs; the first edit stamps Processed By. */
  setReleaseRequest: (fields: Partial<ReleaseRequestDraft>, by: string | null) => void;
  submitReleaseRequest: (by: string | null) => void;
  /** Fill with Sample Data — also fills the Amortization Schedule when the officer hasn't started one. */
  fillReleaseRequestSample: (amortizationDefaults: AmortizationDefaults, officer: string | null) => void;
  clearReleaseRequestSample: () => void;
  /** Loan Processing's Check → Approve (2026-12-14, Report Approvals): the checker marks the submitted
   * Processing Slip / Amortization Schedule as Checked → For Approval; the approver Approves. Either can
   * Return it with a reason — the form reopens for the officer. */
  checkLoanProcessing: (doc: LoanProcessingDoc, by: string) => void;
  /** The Noted step (2026-12-29, Request Release): For Noting → For Approval. */
  noteLoanProcessing: (doc: LoanProcessingDoc, by: string) => void;
  approveLoanProcessing: (doc: LoanProcessingDoc, by: string) => void;
  returnLoanProcessing: (doc: LoanProcessingDoc, by: string, reason: string) => void;
  /** Endorse — the Presentation's voters vote on the memo (Report Approvals → Memorandum Approval). */
  endorseReviewsApprovalMemorandum: (by: string | null) => void;
  voteReviewsApprovalMemorandum: (committee: Committee, attendeeId: string, vote: AttendeeVote, remarks: string) => void;
  /** Every voter votes — most approve (Approved) or most decline (Disapproved). */
  fillMemorandumSampleVotes: (outcome?: 'approved' | 'disapproved') => void;
  /** Report Approvals → Memorandum Approval with nothing endorsed yet (run on opening it): the
   * client Deferred (an ended step reopened — a simulation), the memo filled with the sample (blank
   * fields only) and endorsed — so there is always a memo to vote on. */
  fillMemorandumApprovalSample: (officer: string | null) => void;
  /** The Memorandum Approval admin page's floating settings (2026-12-10): Ongoing Vote / Approved /
   * Declined — the memo endorsed and its votes set (a simulation; an ended step is reopened). */
  simulateMemorandumOutcome: (outcome: 'ongoing' | 'approved' | 'disapproved', officer: string | null) => void;
  /** Retain Credit Approval — back to the client on the first letter. */
  retainReviewsApprovalCreditApproval: (by: string | null) => void;
  /** The memo approved (2026-12-10): Proceed to Requirement Checklist / Proceed to Credit Approval —
   * the Credit Approval is returned, the Presentation starts over and this step starts a new round
   * (the memo kept in `revisions`). Replaces Collateral Amendments → Endorse to Appraisal. */
  proceedMemorandumTo: (target: 'requirement-checklist' | 'credit-approval', by: string | null) => void;
  fillReviewsApprovalSample: (officer: string | null) => void;
  clearReviewsApprovalSample: () => void;
  // Legal (docs/220-legal.md): generate the requested documents, send them for signing, upload
  // the signed copies, decide.
  generateLegalDocument: (key: LegalDocument, fields: Record<string, string>) => void;
  markLegalForSigning: () => void;
  uploadSignedLegalDocument: (key: LegalDocument, fileName: string, fileData: string) => void;
  decideLegal: (decision: LegalDecision, remarks: string, by: string | null) => void;
  // Annotation Fee (docs/220-legal.md, 2026-12-03): encode → Submit for Approval → Fee Approvals
  // (approve / decline) → payment submitted → verified (Payment Verification).
  createAnnotationFee: (data: Pick<AnnotationFeeDraft, 'collateralIds' | 'propertyOwner' | 'propertyDescription' | 'mortgageType' | 'loanAmount' | 'inputs'>) => void;
  resubmitAnnotationFee: (id: string, data: Pick<AnnotationFeeDraft, 'propertyOwner' | 'propertyDescription' | 'mortgageType' | 'loanAmount' | 'inputs'>) => void;
  /** `revision` — the one the approver saw; a later edit stops it (the conflict, 2026-12-03). */
  approveAnnotationFee: (id: string, revision?: number) => void;
  declineAnnotationFee: (id: string, reason: string, revision?: number) => void;
  setAnnotationFeePayment: (id: string, data: Partial<PaymentDetails>) => void;
  markAnnotationFeeAsPaid: (id: string) => void;
  /** `context` — the application's details for the templates (the page knows them). */
  fillLegalSample: (context: LegalContext, officer: string | null) => void;
  clearLegalSample: () => void;
  createAppraisalReportBundle: (
    tctGroupIds: string[],
    appraiserType: AppraiserType,
    appraiserName: string | null,
    targetCompletionDate: string | null,
    fee?: { feeNeeded: FeeNeeded; feeAmount: string; feeDescription: string; feeRemarks: string }
  ) => void;
  setAppraisalBundleAppraiserType: (bundleId: string, appraiserType: AppraiserType) => void;
  setAppraisalBundleFee: (
    bundleId: string,
    data: Partial<Pick<AppraisalReportBundle, 'feeNeeded' | 'feeAmount' | 'feeDescription' | 'feeRemarks'>>
  ) => void;
  setAppraisalBundleReport: (bundleId: string, data: Partial<AppraisalReport>) => void;
  setAppraisalBundleLandTitle: (
    bundleId: string,
    tctGroupId: string,
    data: Partial<AppraisalReportLandTitle>
  ) => void;
  // "Basis of Valuation (Land)" comparables — a report-wide array (see
  // BasisOfValuationComparable), not per-TCT.
  addAppraisalBundleComparable: (bundleId: string) => void;
  updateAppraisalBundleComparable: (
    bundleId: string,
    comparableId: string,
    data: Partial<Omit<BasisOfValuationComparable, 'id'>>
  ) => void;
  removeAppraisalBundleComparable: (bundleId: string, comparableId: string) => void;
  // Partial<AppraisalChattelReport> in full (not Omit-restricted) — mirrors
  // setAppraisalBundleReport's own precedent for AppraisalReport, since the
  // "Fill with Sample Data" flow (sample-appraisal-report.ts) needs to
  // bulk-replace the checklist/market-survey arrays in one call, the same
  // way buildSampleAppraisalReport bulk-replaces landTitles/improvements.
  // The editable per-item UI still goes through the dedicated
  // setAppraisalChecklistItem/setAppraisalConditionItem/
  // setAppraisalFunctionItem/*MarketSurveyEntry mutators below, which this
  // wider type does not change.
  setAppraisalBundleChattelReport: (
    bundleId: string,
    data: Partial<AppraisalChattelReport>
  ) => void;
  setAppraisalChecklistItem: (
    bundleId: string,
    listKey: 'accessories' | 'powerFeatures',
    itemId: string,
    data: Partial<Pick<AppraisalChecklistItem, 'checked' | 'comments'>>
  ) => void;
  setAppraisalConditionItem: (
    bundleId: string,
    itemId: string,
    data: Partial<Pick<AppraisalConditionItem, 'rating' | 'comments'>>
  ) => void;
  setAppraisalFunctionItem: (
    bundleId: string,
    itemId: string,
    data: Partial<Pick<AppraisalFunctionItem, 'rating'>>
  ) => void;
  addAppraisalMarketSurveyEntry: (bundleId: string) => void;
  updateAppraisalMarketSurveyEntry: (
    bundleId: string,
    entryId: string,
    data: Partial<Omit<AppraisalMarketSurveyEntry, 'id'>>
  ) => void;
  removeAppraisalMarketSurveyEntry: (bundleId: string, entryId: string) => void;
  // Partial<AppraisalMachineriesReport> in full — same reasoning as
  // setAppraisalBundleChattelReport above (sample-fill needs to
  // bulk-replace `machineries`); per-item edits still go through
  // addAppraisalMachineryEntry/updateAppraisalMachineryEntry/
  // removeAppraisalMachineryEntry.
  setAppraisalBundleMachineriesReport: (
    bundleId: string,
    data: Partial<AppraisalMachineriesReport>
  ) => void;
  addAppraisalMachineryEntry: (bundleId: string) => void;
  updateAppraisalMachineryEntry: (
    bundleId: string,
    entryId: string,
    data: Partial<Omit<AppraisalMachineryEntry, 'id'>>
  ) => void;
  removeAppraisalMachineryEntry: (bundleId: string, entryId: string) => void;
  deleteAppraisalReportBundle: (bundleId: string) => void;
  clearAllAppraisalBundleReports: () => void;
  // Per-bundle fee-approval actions — each bundle (appraiser assignment)
  // has its OWN feeApprovalStatus now, submitted/approved/declined
  // independently of every other bundle on the same application. See
  // docs/170-request-appraiser.md (Appraisal Fee → Data model).
  // A bundle submits on its own once its own fee decision is filled in
  // (feeNeeded !== null) — no whole-application gate requiring every
  // sibling bundle to also have a decision first.
  // Fires from `'not-submitted'` OR `'declined'` — a decline leaves this
  // bundle's own Yes/No/amount/description/remarks exactly as they were
  // (see declineAppraisalBundleFee below), so re-submitting after
  // revising them is the same call as the very first submission, just
  // from a different starting status.
  submitAppraisalBundleFeeForApproval: (bundleId: string) => void;
  approveAppraisalBundleFee: (bundleId: string) => void;
  declineAppraisalBundleFee: (bundleId: string, reason: string) => void;
  // Dev/testing shortcut — wipes one bundle's fee flow back to its very
  // first state: that bundle's own feeApprovalStatus back to
  // 'not-submitted', its own date/reason fields back to null/'', and its
  // own feeNeeded/feeAmount/feeDescription/feeRemarks back to
  // null/''/''/''. Does NOT touch that bundle's appraiser
  // assignment/report content — only the fee decision fields — so a
  // tester can restart the fee request/approval/settlement cycle without
  // losing the bundle's assignment or an already-filled-in report. Every
  // other bundle on the application is untouched.
  resetAppraisalBundleFees: (bundleId: string) => void;
  // Restores this one bundle's own report back to a genuinely fresh,
  // blank, editable state (uploadedAt/headApprovalStatus-independent —
  // it only touches this bundle's `report`) — for a tester stuck on a
  // bundle whose report reads as submitted from earlier testing, without
  // needing to reset the whole session. Sibling bundles are untouched.
  resetAppraisalBundleReport: (bundleId: string) => void;
  // Payment (docs/210-request-payments.md) — one shared shape. setXPayment
  // merges partial edits into the draft; markXAsPaid stamps paidAt, same
  // "one final action, no separate save-draft state" convention the
  // modal itself follows. CI Fee stays one flat payment record (no bundle
  // concept); Appraisal Fee's payment is now per-bundle, same as its
  // approval.
  setCiFeePayment: (data: Partial<PaymentDetails>) => void;
  markCiFeeAsPaid: () => void;
  setAppraisalBundleFeePayment: (bundleId: string, data: Partial<PaymentDetails>) => void;
  markAppraisalBundleFeeAsPaid: (bundleId: string) => void;
  addCreditInvestigationDocument: (
    label: string,
    uploadedBy: string,
    file: { fileName: string; fileUrl: string }
  ) => void;
  removeCreditInvestigationDocument: (key: string) => void;
  addCiOutreachMessage: (message: { channel: OutreachChannel; text: string }) => void;
  markStepEntered: (step: ReviewStep) => void;
  addToNegativeList: (entry: Omit<NegativeListEntry, 'recordedAt'>) => void;
  /** The Negative List's floating settings (2026-12-10): sample entries, one per process. */
  fillNegativeListSample: () => void;
  clearNegativeListSample: () => void;
  resetReview: () => void;
  logout: () => void;
};

const STORAGE_KEY = 'hhc-lms-admin-session';

// Exported so NegativeCreditReportCard can tell this generic boilerplate
// apart from officer-edited text before overwriting it with the finding's
// specific bureau + reason — see that component's narrative-default effect.
export const GENERIC_NEGATIVE_RECORD_TEXT =
  'Source of information: BAP Credit Bureau / CMAP report on accounts under watch lists, cancelled credit cards, adverse classified loan file, closed current account and court case file as of ';

// Same factory-not-constant rationale as createInitialReview below — also
// reused directly by resetNegativeCreditReport(), so "start the form over"
// and "start a whole new review" can never drift out of sync.
function createInitialNegativeCreditReport(): NegativeCreditReport {
  return {
    thru: '',
    negativeRecordText: GENERIC_NEGATIVE_RECORD_TEXT,
    accountFindings: [],
    cancelledCreditCards: [],
    adverseClassifiedLoans: [],
    closedCurrentAccounts: [],
    recommendationRemarks:
      'In view of the foregoing, Credit Department is hereby recommending the said loan application to proceed.',
    submitted: false,
  };
}

// A sample upload time for the seeded documents — two days before the sample
// is created (it was the epoch, which read as 01/01/1970).
function sampleUploadedAt() {
  return new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
}
const isEpoch = (at: string | null | undefined) => !!at && new Date(at).getTime() === 0;

// Pre-populates every fixed document (Credit Investigation, Appraisal-group
// seeds, and Financial Evaluation alike) as already received, with a sample
// fileName and its metadata's freshStatus/freshNote already applied — none
// start 'missing'.
function createInitialRequirementDocuments(): RequirementDoc[] {
  return REQUIREMENT_DOC_META.map((meta) => ({
    key: meta.key,
    status: meta.freshStatus,
    aiNote: meta.freshNote,
    fileName: 'sample-local-pdf.pdf',
    fileUrl: '/assets/documents/sample-local-pdf.pdf',
    uploadedAt: sampleUploadedAt(),
    uploadedBy: 'Ramon Cruz',
    remarks: '',
    reviewed: false,
  }));
}

// The Credit Investigation Document Checklist has no fixed documents of its
// own — it displays review.requirementChecklist.documents (the
// creditInvestigation tab) read-only, since those were already collected one
// step earlier. This array only ever holds ad-hoc custom rows an officer
// adds via addCreditInvestigationDocument.
function createInitialCreditInvestigationDocuments(): CreditInvestigationDoc[] {
  return [];
}

// Default-seed factories for CI Report's repeatable "Add X" list sections —
// a fresh/cleared report starts each of these arrays with exactly one blank
// entry (instead of []) so the form shows one ready-to-fill card up front.
// These mirror the shape of each UI file's own local create*Entry() factory
// 1:1 (ci-report-commercial-sections.tsx / ci-report-consumer-sections.tsx)
// but live here since admin-context.tsx owns all CiReport data-shape
// factories — the UI files' own factories stay untouched and are still used
// by each section's runtime "Add" button. All ids here use
// crypto.randomUUID() for consistency with the rest of this file, including
// for the Commercial Bank Account entry whose UI-file counterpart oddly
// uses Math.random().toString(36).slice(2) instead — standardizing here
// since this is a fresh default seed, not preserved stored data.
function createDefaultCommercialTradeEntry(): CiCommercialTradeEntry {
  return {
    id: crypto.randomUUID(),
    companyName: '',
    contactPerson: '',
    position: '',
    mobileNumber: '',
    email: '',
    telephoneNo: '',
    localExtension: '',
    transactionDetails: '',
    paymentTerms: '',
    yearsOfContract: '',
    remarks: '',
  };
}

function createDefaultManagementEntry(): CiManagementEntry {
  return {
    id: crypto.randomUUID(),
    fullName: '',
    birthdate: '',
    birthPlace: '',
    nationality: '',
    spousePartner: '',
    homeAddress: '',
    jobTitle: '',
    education: '',
    otherBusiness: '',
    tin: '',
    mobileNumber: '',
  };
}

function createDefaultTrusteeEntry(): CiTrusteeEntry {
  return { id: crypto.randomUUID(), fullName: '', position: '', birthdate: '' };
}

// Seeds only the top-level Stockholder entry — subStockholders stays an
// empty array since sub-stockholders are a nested, conditionally-shown list
// (only for stockholderType === 'corporation') and should not be
// pre-populated.
function createDefaultStockholderEntry(): CiStockholderEntry {
  return {
    id: crypto.randomUUID(),
    stockholderType: '',
    name: '',
    amountSubscribed: '',
    amountPaidUp: '',
    percentageShare: '',
    subStockholders: [],
  };
}

function createDefaultCommercialBankAccountEntry(): CiCommercialBankAccountEntry {
  return {
    id: crypto.randomUUID(),
    bankName: '',
    branch: '',
    accountNumber: '',
    accountType: '',
    averageDailyBalance: '',
    dateVerified: '',
    experience: '',
    contactPerson: '',
    contactNumber: '',
  };
}

function createDefaultChildEntry(): CiChildEntry {
  return { id: crypto.randomUUID(), name: '', age: '', occupationOrSchool: '' };
}

function createDefaultIncomeSourceEntry(): CiIncomeSourceEntry {
  return {
    id: crypto.randomUUID(),
    incomeType: '',
    companyName: '',
    owner: '',
    percentOfShare: '',
    remarks: '',
  };
}

function createDefaultBankAccountEntry(): CiBankAccountEntry {
  return { id: crypto.randomUUID(), bankName: '', accountType: '', accountNumber: '', averageMonthlyBalance: '' };
}

function createInitialCiReport(): CiReport {
  return {
    type: '',
    visitDate: '',
    subjectAsOf: '',
    spouseNotes: '',
    children: [createDefaultChildEntry()],
    residencePermanentAddress: '',
    residenceProvince: '',
    residenceCity: '',
    residenceBarangay: '',
    residenceStreetAddress: '',
    residenceAddressType: '',
    residenceLengthOfStay: '',
    residenceLandmark: '',
    residenceRemarks: '',
    presentSameAsPermanent: false,
    presentProvince: '',
    presentCity: '',
    presentBarangay: '',
    presentStreetAddress: '',
    presentAddressType: '',
    presentLengthOfStay: '',
    presentLandmark: '',
    presentRemarks: '',
    employmentStatus: '',
    employmentType: '',
    employerName: '',
    position: '',
    employerAddress: '',
    employerTelNo: '',
    employerEmail: '',
    salary: '',
    annualIncome: '',
    lengthOfService: '',
    numberOfRegEmployees: '',
    numberOfContrEmployees: '',
    isUnionized: '',
    secDtiRegNo: '',
    secDtiRegDate: '',
    secDtiExpDate: '',
    employmentRemarks: '',
    suppliers: [],
    customers: [],
    assetsNotes: '',
    otherIncomeSources: [createDefaultIncomeSourceEntry()],
    loanPurposeNotes: '',
    bankAccounts: [createDefaultBankAccountEntry()],
    consumerDocuments: [],
    negativeRecordSourceNote:
      'Source of information: BAP Credit Bureau / CMAP report on accounts under watch lists, cancelled credit cards, adverse classified loan file, closed current account and court case file as of ',
    negativeRecordFinding: '',
    negativeRecordRemarks: '',
    healthAndHabitsNotes: '',
    commentsNotes: '',
    recommendation: '',
    recommendationNotes: '',
    businessLineOfBusiness: '',
    businessAuthorizedCapitalStock: '',
    businessOwner: '',
    businessTerritory: '',
    businessRegularEmployees: '',
    businessContractualEmployees: '',
    premisesConstructionDescription: '',
    premisesAreaDescription: '',
    locationOwned: '',
    equipmentOwned: '',
    facilitiesDescription: '',
    commercialSuppliers: [createDefaultCommercialTradeEntry()],
    commercialCustomers: [createDefaultCommercialTradeEntry()],
    management: [createDefaultManagementEntry()],
    businessTypeOverride: '',
    trustees: [createDefaultTrusteeEntry()],
    stockholders: [createDefaultStockholderEntry()],
    commercialBankAccounts: [createDefaultCommercialBankAccountEntry()],
    commercialDocuments: [],
    transcriptFileName: null,
    transcriptUploadedAt: null,
    reviewed: { commercial: null, consumer: null },
  };
}

function createInitialCreditInvestigation(): CreditInvestigation {
  return {
    documents: createInitialCreditInvestigationDocuments(),
    outreachMessages: [],
    ciFeeStatus: 'not-requested',
    ciFeeAmount: '',
    ciFeeAmountDescription: '',
    ciFeeRemarks: '',
    ciFeeDeclineReason: '',
    ciFeeSubmittedAt: null,
    ciFeeApprovedAt: null,
    ciFeePayment: createEmptyPaymentDetails(),
    report: createInitialCiReport(),
    decision: 'pending',
    decisionReason: '',
  };
}

function createInitialCashFlowStatement(): CashFlowStatement {
  return {
    computationType: 'add-on',
    fixedIncomeCombined: '',
    fixedIncomeBorrowerOnly: '',
    variableIncomeCombined: '',
    variableIncomeBorrowerOnly: '',
    otherIncomeCombined: '',
    otherIncomeBorrowerOnly: '',
    lessDeductionsCombined: '',
    lessDeductionsBorrowerOnly: '',
    fixedExpenseCombined: '',
    fixedExpenseBorrowerOnly: '',
    utilitiesCombined: '',
    utilitiesBorrowerOnly: '',
    transportCombined: '',
    transportBorrowerOnly: '',
    otherExpenseCombined: '',
    otherExpenseBorrowerOnly: '',
    miscExpensesCombined: '',
    miscExpensesBorrowerOnly: '',
    adjustedExpensePercentCombined: '',
    adjustedExpensePercentBorrowerOnly: '',
    otherLoans: [],
    principalCombined: '',
    principalBorrowerOnly: '',
    interestRateCombined: '',
    interestRateBorrowerOnly: '',
    termCombined: '',
    termBorrowerOnly: '',
    savedAt: null,
    decision: 'pending',
    decisionReason: '',
  };
}

// Routes a nested bank-statement mutation to the one statement it targets —
// every add/update/remove for deposits, daily balances, and files goes
// through here so the 10 nested setters don't each re-spread `bankStatements`.
// Mirrors `updateBureauFiles` from the bureau-reports multi-file work.
function updateOneBankStatement(
  review: ApplicationReview,
  id: string,
  updater: (statement: BankStatement) => BankStatement
): ApplicationReview {
  return {
    ...review,
    bankStatements: review.bankStatements.map((statement) =>
      statement.id === id ? updater(statement) : statement
    ),
  };
}

function createBankStatement(id: string): BankStatement {
  return {
    id,
    statementFileName: null,
    statementUploadedAt: null,
    depositoryBank: '',
    accountName: '',
    accountNumber: '',
    monthFrom: '',
    monthTo: '',
    deposits: [],
    dailyBalances: [],
  };
}

// One realistic, fully-populated bank statement's worth of field values (6
// monthly deposits, 3 quarterly average-balance rows) — shared by both the
// whole-page "Fill with Sample Data" action (createSampleBankStatement) and
// a single statement's own "Upload bank statement" auto-fill
// (uploadBankStatementFile), so both simulate the exact same deterministic
// extraction rather than keeping two copies of sample data in sync.
function sampleBankStatementFields(): Omit<
  BankStatement,
  'id' | 'statementFileName' | 'statementUploadedAt'
> {
  return {
    depositoryBank: 'BDO Unibank',
    accountName: 'Juan A. Dela Cruz',
    accountNumber: '0012-3456-7890',
    monthFrom: 'January',
    monthTo: 'June',
    deposits: [
      { id: crypto.randomUUID(), date: '2026-01-15', amount: '185000' },
      { id: crypto.randomUUID(), date: '2026-02-16', amount: '172500' },
      { id: crypto.randomUUID(), date: '2026-03-16', amount: '198000' },
      { id: crypto.randomUUID(), date: '2026-04-15', amount: '164000' },
      { id: crypto.randomUUID(), date: '2026-05-15', amount: '210000' },
      { id: crypto.randomUUID(), date: '2026-06-15', amount: '176000' },
    ],
    dailyBalances: [
      { id: crypto.randomUUID(), periodFrom: '2026-01-01', periodTo: '2026-02-28', balance: '312000' },
      { id: crypto.randomUUID(), periodFrom: '2026-03-01', periodTo: '2026-04-30', balance: '287500' },
      { id: crypto.randomUUID(), periodFrom: '2026-05-01', periodTo: '2026-06-30', balance: '341000' },
    ],
  };
}

// Dev/QA "Fill with Sample Data" — one realistic, fully-populated bank
// statement.
function createSampleBankStatement(): BankStatement {
  return {
    id: crypto.randomUUID(),
    statementFileName: null,
    statementUploadedAt: null,
    ...sampleBankStatementFields(),
  };
}

// --- Sample data for the whole Financial Evaluation "Fill with Sample Data"
// page action (Cash Flow Statement + Financial Statement + Bank Loans +
// Financial Highlights + Additional Financial Files), seeded together so a
// demo pass has data everywhere.

function createSampleAdditionalFinancialFiles(): AdditionalFinancialFile[] {
  const uploadedAt = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      fileName: 'supplier-contract-2026.pdf',
      fileData: '/assets/documents/sample-local-pdf.pdf',
      remarks: 'Signed 2-year supply agreement with primary distributor.',
      uploadedAt,
    },
    {
      id: crypto.randomUUID(),
      fileName: 'warehouse-lease.pdf',
      fileData: '/assets/documents/sample-local-pdf.pdf',
      remarks: '',
      uploadedAt,
    },
  ];
}

function createSampleCashFlowStatement(): CashFlowStatement {
  return {
    computationType: 'add-on',
    fixedIncomeCombined: '85000',
    fixedIncomeBorrowerOnly: '55000',
    variableIncomeCombined: '20000',
    variableIncomeBorrowerOnly: '12000',
    otherIncomeCombined: '15000',
    otherIncomeBorrowerOnly: '0',
    lessDeductionsCombined: '8000',
    lessDeductionsBorrowerOnly: '5000',
    fixedExpenseCombined: '30000',
    fixedExpenseBorrowerOnly: '20000',
    utilitiesCombined: '6000',
    utilitiesBorrowerOnly: '4000',
    transportCombined: '5000',
    transportBorrowerOnly: '3500',
    otherExpenseCombined: '4000',
    otherExpenseBorrowerOnly: '2500',
    miscExpensesCombined: '3000',
    miscExpensesBorrowerOnly: '2000',
    adjustedExpensePercentCombined: '10',
    adjustedExpensePercentBorrowerOnly: '10',
    otherLoans: [
      {
        id: crypto.randomUUID(),
        lender: 'BPI Auto Loan',
        monthlyAmortizationCombined: '9500',
        monthlyAmortizationBorrowerOnly: '9500',
      },
    ],
    principalCombined: '2500000',
    principalBorrowerOnly: '2500000',
    interestRateCombined: '18',
    interestRateBorrowerOnly: '18',
    termCombined: '36',
    termBorrowerOnly: '36',
    savedAt: new Date().toISOString(),
    decision: 'pending',
    decisionReason: '',
  };
}

function createSampleFinancialStatement(): FinancialStatement {
  // 2024 → 2026 growing actuals; Interim ≈ half-year; Projected ≈ 2026 +
  // growth. Each period's Balance Sheet tallies (assets = liabilities +
  // equity) on the fixed rows.
  const sheet = (rows: Partial<BalanceSheetValues>): BalanceSheetValues => ({ ...createBlankBalanceSheet(), ...rows });
  const base: Record<FinancialPeriod, Partial<FinancialStatementPeriod>> = {
    '2024': {
      grossSales: '21300000', costOfGoodsSold: '13800000', operatingExpenses: '3950000',
      otherIncomeExpense: '150000', interestExpense: '390000', provisionForTaxes: '640000',
      depreciation: '380000',
      balanceSheet: sheet({
        cash: '3200000', accountsReceivableTrade: '2900000', inventory: '1500000',
        propertyPlantEquipment: '9600000',
        accountsPayableTrade: '2600000', shortTermLoansPayable: '1700000',
        longTermLoanPayable: '4800000',
        capital: '3000000', retainedEarnings: '4700000', netIncome: '400000',
      }),
    },
    '2025': {
      grossSales: '24800000', costOfGoodsSold: '15600000', operatingExpenses: '4300000',
      otherIncomeExpense: '180000', interestExpense: '360000', provisionForTaxes: '850000',
      depreciation: '410000',
      balanceSheet: sheet({
        cash: '3700000', accountsReceivableTrade: '3300000', inventory: '1700000',
        propertyPlantEquipment: '10100000',
        accountsPayableTrade: '2800000', shortTermLoansPayable: '1700000',
        longTermLoanPayable: '4400000',
        capital: '3000000', retainedEarnings: '6400000', netIncome: '500000',
      }),
    },
    '2026': {
      grossSales: '26200000', costOfGoodsSold: '16400000', operatingExpenses: '4450000',
      otherIncomeExpense: '190000', interestExpense: '350000', provisionForTaxes: '920000',
      depreciation: '420000',
      balanceSheet: sheet({
        cash: '4000000', accountsReceivableTrade: '3400000', inventory: '1750000',
        propertyPlantEquipment: '10250000',
        accountsPayableTrade: '2850000', shortTermLoansPayable: '1700000',
        longTermLoanPayable: '4200000',
        capital: '3000000', retainedEarnings: '7100000', netIncome: '550000',
      }),
    },
    interim: {
      grossSales: '13200000', costOfGoodsSold: '8300000', operatingExpenses: '2250000',
      otherIncomeExpense: '95000', interestExpense: '180000', provisionForTaxes: '460000',
      depreciation: '210000',
      balanceSheet: sheet({
        cash: '4000000', accountsReceivableTrade: '3400000', inventory: '1700000',
        propertyPlantEquipment: '10000000',
        accountsPayableTrade: '2700000', shortTermLoansPayable: '1700000',
        longTermLoanPayable: '4200000',
        capital: '3000000', retainedEarnings: '7200000', netIncome: '300000',
      }),
    },
    projected: {
      grossSales: '27500000', costOfGoodsSold: '17100000', operatingExpenses: '4600000',
      otherIncomeExpense: '200000', interestExpense: '340000', provisionForTaxes: '980000',
      depreciation: '430000',
      balanceSheet: sheet({
        cash: '4300000', accountsReceivableTrade: '3500000', inventory: '1800000',
        propertyPlantEquipment: '10400000',
        accountsPayableTrade: '2900000', shortTermLoansPayable: '1700000',
        longTermLoanPayable: '4000000',
        capital: '3000000', retainedEarnings: '7800000', netIncome: '600000',
      }),
    },
  };
  return FINANCIAL_PERIODS.reduce((acc, period) => {
    acc[period] = { ...createBlankFinancialStatementPeriod(), ...base[period], balanceSheetSaved: true };
    return acc;
  }, {} as FinancialStatement);
}

function createSampleBankLoans(): BankLoans {
  return {
    bankRows: [
      {
        id: crypto.randomUUID(),
        institution: 'BDO Unibank',
        facility: 'Term Loan',
        approvedAmount: '8000000',
        amountPreviousYear: '6500000',
        amountOutstanding: '5200000',
        balanceAsOfDate: '2025-12-31',
        projectionAmount: '4800000',
        security: 'Real Estate Mortgage',
        dateGranted: '2022-03-15',
        expiry: '2027-03-15',
        term: '60',
        interestRate: '9.5',
        principalPaid: '2800000',
        paymentHandling: 'Post-dated checks',
        principalAmortizationPerMonth: '133333',
        interestAmortizationPerMonth: '41167',
        principalPaymentAsOf: '2800000',
        interestPaymentAsOf: '890000',
        projectedPrincipalPaymentDec: '1600000',
        projectedInterestDec: '494000',
      },
      {
        id: crypto.randomUUID(),
        institution: 'BPI',
        facility: 'Revolving Credit Line',
        approvedAmount: '3000000',
        amountPreviousYear: '2100000',
        amountOutstanding: '1500000',
        balanceAsOfDate: '2025-12-31',
        projectionAmount: '1200000',
        security: 'Chattel Mortgage',
        dateGranted: '2023-06-01',
        expiry: '2026-06-01',
        term: '36',
        interestRate: '10.25',
        principalPaid: '1500000',
        paymentHandling: 'Auto-debit arrangement',
        principalAmortizationPerMonth: '83333',
        interestAmortizationPerMonth: '12813',
        principalPaymentAsOf: '1500000',
        interestPaymentAsOf: '153750',
        projectedPrincipalPaymentDec: '1000000',
        projectedInterestDec: '102500',
      },
    ],
    pgfcRows: [
      {
        id: crypto.randomUUID(),
        institution: 'PGFC',
        facility: 'Existing Term Loan',
        approvedAmount: '5000000',
        amountPreviousYear: '3800000',
        amountOutstanding: '2900000',
        balanceAsOfDate: '2025-12-31',
        projectionAmount: '2400000',
        security: 'Real Estate Mortgage',
        dateGranted: '2021-09-10',
        expiry: '2026-09-10',
        term: '60',
        interestRate: '12',
        principalPaid: '2100000',
        paymentHandling: 'Post-dated checks',
        principalAmortizationPerMonth: '83333',
        interestAmortizationPerMonth: '29000',
        principalPaymentAsOf: '2100000',
        interestPaymentAsOf: '348000',
        projectedPrincipalPaymentDec: '1000000',
        projectedInterestDec: '288000',
      },
    ],
    proposed: {
      projectionAmount: '25000000',
      interestRate: '21',
      principalPaymentAsOfDate: '2026-01-31',
      interestPaymentAsOfDate: '2026-01-31',
      projectedPrincipalPaymentDec: '4200000',
      projectedInterestDec: '3900000',
    },
  };
}

function createSampleFinancialHighlights(): FinancialHighlights {
  const base: Record<FinancialPeriod, Partial<FinancialHighlightsPeriod>> = {
    '2024': { daysInventory: '54', daysReceivable: '39', daysPayable: '37', ebitda: '3650000', totalLoans: '10600000', annualDebtService: '2350000', rating: 'BBB-', adjustedRate: '17.5' },
    '2025': { daysInventory: '51', daysReceivable: '37', daysPayable: '38', ebitda: '4250000', totalLoans: '9600000', annualDebtService: '2300000', rating: 'BBB', adjustedRate: '17' },
    '2026': { daysInventory: '50', daysReceivable: '36', daysPayable: '39', ebitda: '4500000', totalLoans: '9300000', annualDebtService: '2280000', rating: 'BBB', adjustedRate: '17' },
    interim: { daysInventory: '50', daysReceivable: '36', daysPayable: '39', ebitda: '2400000', totalLoans: '9200000', annualDebtService: '1150000', rating: 'BBB', adjustedRate: '17' },
    projected: { daysInventory: '49', daysReceivable: '35', daysPayable: '40', ebitda: '4700000', totalLoans: '9000000', annualDebtService: '2250000', rating: 'BBB', adjustedRate: '16.5' },
  };
  return FINANCIAL_PERIODS.reduce((acc, period) => {
    acc[period] = { ...createBlankFinancialHighlightsPeriod(), ...base[period] };
    return acc;
  }, {} as FinancialHighlights);
}

function createBlankFinancialStatementPeriod(): FinancialStatementPeriod {
  return {
    grossSales: '',
    salesReturns: '',
    costOfGoodsSold: '',
    operatingExpenses: '',
    otherIncomeExpense: '',
    interestExpense: '',
    provisionForTaxes: '',
    depreciation: '',
    balanceSheet: createBlankBalanceSheet(),
    balanceSheetSaved: false,
  };
}

function createInitialFinancialStatement(): FinancialStatement {
  return FINANCIAL_PERIODS.reduce((acc, period) => {
    acc[period] = createBlankFinancialStatementPeriod();
    return acc;
  }, {} as FinancialStatement);
}

function createInitialBankLoans(): BankLoans {
  return {
    bankRows: [],
    pgfcRows: [],
    proposed: {
      projectionAmount: '',
      interestRate: '',
      principalPaymentAsOfDate: '',
      interestPaymentAsOfDate: '',
      projectedPrincipalPaymentDec: '',
      projectedInterestDec: '',
    },
  };
}

function createBankLoanRow(): BankLoanRow {
  return {
    id: crypto.randomUUID(),
    institution: '',
    facility: '',
    approvedAmount: '',
    amountPreviousYear: '',
    amountOutstanding: '',
    balanceAsOfDate: '',
    projectionAmount: '',
    security: '',
    dateGranted: '',
    expiry: '',
    term: '',
    interestRate: '',
    principalPaid: '',
    paymentHandling: '',
    principalAmortizationPerMonth: '',
    interestAmortizationPerMonth: '',
    principalPaymentAsOf: '',
    interestPaymentAsOf: '',
    projectedPrincipalPaymentDec: '',
    projectedInterestDec: '',
  };
}

function createBlankFinancialHighlightsPeriod(): FinancialHighlightsPeriod {
  return {
    daysInventory: '',
    daysReceivable: '',
    daysPayable: '',
    ebitda: '',
    totalLoans: '',
    annualDebtService: '',
    rating: '',
    adjustedRate: '',
  };
}

function createInitialFinancialHighlights(): FinancialHighlights {
  return FINANCIAL_PERIODS.reduce((acc, period) => {
    acc[period] = createBlankFinancialHighlightsPeriod();
    return acc;
  }, {} as FinancialHighlights);
}

function createInitialAppraisal(): Appraisal {
  return {
    clientNotifiedAt: null,
    sentToOdooAt: null,
    paymentReceivedAt: null,
    reportBundles: [],
    headApprovalStatus: 'pending',
    headApprovalDeclineReason: '',
    passed: null,
    failReason: '',
  };
}

// Documents a newly-added TCT/property group starts with — all missing by
// default, since a group is something the officer explicitly adds for a
// specific property they're now collecting paperwork for, not a pre-seeded
// demo state. `seeded: true` (used for the 5 starting groups in
// initialState below) instead pre-populates every document as already
// received AND verified — deliberately overriding
// `meta.freshStatus`/`meta.freshNote` (which can be `'needs-review'` for
// some doc keys, since that shared metadata also drives Requirement
// Checklist/CI's own less-complete "fresh" demo state) rather than reusing
// them here, since Appraisal now gates TCT-to-appraiser assignment on
// every one of a group's 8 documents being `'verified'` (see
// `docsIncomplete()` in appraisal-tct-table.tsx) — the 5 seeded groups
// need to actually be assignable out of the box, not stuck at 6/8 or 7/8
// forever.
function createAppraisalGroupDocuments(seeded = false): RequirementDoc[] {
  return APPRAISAL_DOC_META.map((meta) => {
    if (!seeded) {
      return {
        key: meta.key,
        status: 'missing',
        aiNote: '',
        fileName: null,
        fileUrl: null,
        uploadedAt: null,
        uploadedBy: null,
        remarks: '',
        reviewed: false,
      };
    }
    return {
      key: meta.key,
      status: 'verified',
      aiNote: meta.freshNote,
      fileName: 'sample-local-pdf.pdf',
      fileUrl: '/assets/documents/sample-local-pdf.pdf',
      uploadedAt: sampleUploadedAt(),
      uploadedBy: 'Ramon Cruz',
      remarks: '',
      reviewed: false,
    };
  });
}

function createAppraisalGroup(
  tctNumber: string,
  collateralType: AppraisalCollateralType = 'real-estate',
  seeded = false
): AppraisalTctGroup {
  return {
    id: crypto.randomUUID(),
    tctNumber,
    collateralType,
    documents: createAppraisalGroupDocuments(seeded),
    reportId: null,
  };
}

// A fully blank AppraisalReport for the given TCTs — shared by the
// bundle-creation factory below and resetAppraisalBundleReport (the
// "Simulate: Reset Report" action), so a bundle stuck in a submitted/
// filled-in state from earlier testing can be restored to a genuinely
// fresh, editable report without re-seeding the whole session.
function createBlankAppraisalReport(tctGroupIds: string[]): AppraisalReport {
  return {
    dateReport: '',
    dateInspected: '',
    requestingOfficer: '',
    branch: '',

    accountName: '',
    accountAddress: '',

    registeredOwner: '',
    locationOfProperty: '',
    landTitles: tctGroupIds.map((tctGroupId) => createAppraisalReportLandTitle(tctGroupId)),
    encumbrancesRemarks: '',

    streetFrontage: '',
    streetWidth: '',
    surfacing: '',
    averageDepth: '',
    approxShape: '',
    topography: '',
    neighborhood: '',
    presentUse: '',

    utilityPublicConveyance: '',
    utilityElectricity: '',
    utilityWater: '',
    utilityGasOthers: '',

    // Seeds 3 blank rows up front in every "+ Add"-driven repeatable list
    // below — an appraiser almost always needs at least this many, so
    // starting empty just made them click "+ Add" 3 times before they
    // could begin (matches lotPlotLines' own seeding above).
    improvements: [createAppraisalImprovementEntry(), createAppraisalImprovementEntry(), createAppraisalImprovementEntry()],

    generalConstructionFeatures: '',
    particularDescriptions: [createAppraisalParticularEntry(), createAppraisalParticularEntry(), createAppraisalParticularEntry()],

    basisOfValuationComparables: [createBasisOfValuationComparable(), createBasisOfValuationComparable(), createBasisOfValuationComparable()],
    fairMarketValuePerSqm: '',
    fairMarketValueTotal: '',
    valuationRemarks: '',

    remarksAdditionalInfo: '',
    conditionsForAcceptance: [createAppraisalConditionEntry(), createAppraisalConditionEntry(), createAppraisalConditionEntry()],

    appraisedValue: '',
    roundedFigures: '',
    amountInWords: '',
    leasablePercent: '',
    leasableAmount: '',

    feeAttachments: [],

    attachmentFrontPhoto: null,
    attachmentLeftSidePhoto: null,
    attachmentRightSidePhoto: null,
    attachmentRearPhoto: null,

    fileName: null,
    fileUrl: null,
    uploadedAt: null,
  };
}

export function getBundleUploadedAt(bundle: AppraisalReportBundle): string | null {
  return (
    bundle.realEstateReport.uploadedAt ??
    bundle.chattelReport.uploadedAt ??
    bundle.machineriesReport.uploadedAt ??
    null
  );
}

// Which collateral kind a bundle is — every bundle holds one kind only (the
// TCT table restricts selection to a single kind), so the first member
// group's collateralType decides which of the bundle's 3 report fields is
// the active one. Defaults to 'real-estate' for an empty/unmatched bundle.
export function getBundleCollateralType(
  bundle: AppraisalReportBundle,
  appraisalGroups: AppraisalTctGroup[]
): AppraisalCollateralType {
  return (
    appraisalGroups.filter((group) => bundle.tctGroupIds.includes(group.id))[0]?.collateralType ??
    'real-estate'
  );
}

function createAppraisalReportBundle(
  tctGroupIds: string[],
  appraiserType: AppraiserType,
  appraiserName: string | null,
  targetCompletionDate: string | null,
  fee?: { feeNeeded: FeeNeeded; feeAmount: string; feeDescription: string; feeRemarks: string }
): AppraisalReportBundle {
  return {
    id: crypto.randomUUID(),
    tctGroupIds,
    appraiserType,
    appraiserName,
    targetCompletionDate,
    feeNeeded: fee?.feeNeeded ?? null,
    feeAmount: fee?.feeAmount ?? '',
    feeDescription: fee?.feeDescription ?? '',
    feeRemarks: fee?.feeRemarks ?? '',
    feeApprovalStatus: 'not-submitted',
    feeDeclineReason: '',
    feeSubmittedAt: null,
    feeApprovedAt: null,
    feePayment: createEmptyPaymentDetails(),
    realEstateReport: createBlankAppraisalReport(tctGroupIds),
    chattelReport: createAppraisalChattelReport(),
    machineriesReport: createAppraisalMachineriesReport(),
  };
}

// Canned sample rows for a bureau results table — 2–3 rows are seeded per
// uploaded report file (see `seedBureauRows` below and the
// `addBureauReportFiles`/`replaceBureauReportFile` setters), replacing the
// old officer-driven manual add/remove/edit flow. Fields carry
// realistic-looking dummy values (real
// bank/institution names, dates, case numbers, peso amounts) rather than a
// bare '—' or a "No ___ on record" placeholder phrase — a genuine "nothing
// wrong" bureau result for an existing credit facility still has a real
// account with real numbers, it's just in good standing, so the UI should
// look like an actual completed record rather than an empty/placeholder
// one. CMAP is the one exception: a clean court/legal-case check
// legitimately means no case exists at all (there's no such thing as a
// "court case in good standing"), so its case-detail fields stay
// descriptive rather than fabricating a nonexistent case number/date.
// `defendantSubject` can't use the applicant's real name — admin-context.tsx
// is registration-agnostic and has no access to signUpData anywhere else in
// this file either; threading it in would require a much larger refactor
// out of scope here. Every status/paymentStatus/contractStatus/accountStatus
// field (the ones initial-credit-checking-risk.ts's risk engine pattern-
// matches for "clean") is deliberately UNCHANGED by this — only the
// non-status descriptive fields carry the dummy values.
function createCmapSampleCase(): CmapCase {
  return {
    id: crypto.randomUUID(),
    defendantSubject: 'No court or legal case matched to applicant',
    plaintiff: 'None on record',
    natureOfCase: 'No matching record',
    amountInvolved: '₱0.00',
    caseNo: 'No case number on record',
    dateFiled: 'No filing date on record',
    status: 'No Record Found',
    creditRiskRemarks: 'No adverse court or legal record found.',
  };
}

function createBapNfisSampleRecord(): BapNfisRecord {
  return {
    id: crypto.randomUUID(),
    lendingInstitution: 'BPI Family Savings Bank',
    facility: 'Salary Loan',
    originalLoanAmount: '₱80,000.00',
    dateGranted: '2023-03-14',
    maturityDate: '2025-03-14',
    outstandingBalance: '₱15,400.00',
    paymentHistory: '24 of 24 monthly payments made on time',
    statusRemarks:
      'No cancelled credit card, adversely classified loan, or negative-file indicator found.',
  };
}

// CIBI's sample needs facilityType/originalAmount/monthlyAmortization
// sourced from the current cibiForm state (creditType/financedAmount/
// installment respectively) at the moment its report is uploaded — see
// setCibiForm below.
function createCibiSampleResult(
  facilityType: string,
  originalAmount: string,
  monthlyAmortization: string
): CibiResult {
  return {
    id: crypto.randomUUID(),
    provider: 'CIBI',
    facilityType,
    originalAmount,
    outstandingBalance: '₱0.00',
    overdueAmount: '₱0.00',
    monthlyAmortization,
    paymentStatus: 'Current — No Delinquency',
    remarks: 'CIBI Bureau Score 600. One active account, payments made as agreed.',
  };
}

function createCicSampleContract(): CicContract {
  return {
    id: crypto.randomUUID(),
    contractCode: 'CIC-2023-0417-6620',
    contractType: 'Auto Loan',
    maturityDate: '2026-08-01',
    outstandingBalance: '₱212,300.00',
    overdueAmount: '₱0.00',
    monthlyAmortization: '₱9,850.00',
    contractStatus: 'No Record Found',
    remarks: 'Consistent borrower and account information, no material discrepancy found.',
  };
}

function createLoandexSampleRecord(): LoandexRecord {
  return {
    id: crypto.randomUUID(),
    bankInstitution: 'BDO Unibank',
    loanFacility: 'Personal Loan',
    maturityDate: '2027-01-10',
    outstandingBalance: '₱48,750.00',
    overdueAmount: '₱0.00',
    monthlyAmortization: '₱3,250.00',
    accountStatus: 'Current — No Past-Due Exposure',
    remarks: 'Regular payment activity, no past-due exposure reported.',
  };
}

function createPgfcSampleExposureRecord(): PgfcExposureRecord {
  return {
    id: crypto.randomUUID(),
    principalBalance: '₱0.00',
    interestBalance: '₱0.00',
    maturityDate: 'No date on record',
    remainingTerm: 'No existing term on record',
    lastPaymentDate: 'No payment history on record',
    monthlyAmortization: '₱0.00',
    paymentStatus: 'No Existing Exposure',
    remarks: 'No prior or existing PGFC loan exposure on file.',
  };
}

// Small deterministic hash so the same filename always seeds the same row
// count (2 or 3) — keeps a QA pass reproducible, same rationale as
// simulate-bureau-finding.ts's hash-not-random choice.
function sampleRowCount(fileName: string): number {
  let h = 0;
  for (let i = 0; i < fileName.length; i += 1) h = (h * 31 + fileName.charCodeAt(i)) >>> 0;
  return 2 + (h % 2); // 2 or 3
}

// Alternate descriptive-field values for the 2nd/3rd seeded row of a file, so
// a multi-row table doesn't repeat one identical record. Every status /
// paymentStatus / contractStatus / accountStatus field (the ones the risk
// engine pattern-matches for "clean") is left exactly as the single-row
// factories set it — only non-status descriptive fields vary — so seeding
// sample files still produces a clean/Low read.
function decorateBureauRow(row: BureauResultRow, index: number): BureauResultRow {
  if (index === 0) return row;
  if ('defendantSubject' in row) return row; // CMAP: a clean check has no case to vary
  if ('lendingInstitution' in row) {
    const banks = ['Security Bank', 'RCBC', 'China Bank Savings'];
    const facilities = ['Auto Loan', 'Home Loan'];
    return {
      ...row,
      lendingInstitution: banks[index % banks.length],
      facility: facilities[(index - 1) % facilities.length],
      originalLoanAmount: index === 1 ? '₱250,000.00' : '₱1,200,000.00',
      outstandingBalance: index === 1 ? '₱62,000.00' : '₱410,000.00',
    };
  }
  if ('provider' in row) {
    return { ...row, facilityType: index === 1 ? 'Credit Card' : 'Salary Loan' };
  }
  if ('contractCode' in row) {
    return {
      ...row,
      contractCode: `CIC-2024-${1000 + index * 137}-${2200 + index * 31}`,
      contractType: index === 1 ? 'Personal Loan' : 'Credit Card',
    };
  }
  if ('bankInstitution' in row) {
    const banks = ['Metrobank', 'UnionBank', 'PNB'];
    return {
      ...row,
      bankInstitution: banks[index % banks.length],
      loanFacility: index === 1 ? 'Salary Loan' : 'Credit Line',
    };
  }
  return row; // PGFC: "no existing exposure" doesn't meaningfully vary
}

// The 2–3 sample rows for one uploaded file of a given bureau. CIBI's rows
// still pull facilityType/originalAmount/monthlyAmortization from the CIBI
// intake form (creditType/financedAmount/installment) at the moment the file
// is added.
function seedBureauRows(
  kind: BureauFileKind,
  fileName: string,
  cibi: { creditType: string; financedAmount: string; installment: string }
): BureauResultRow[] {
  const count = sampleRowCount(fileName);
  const make = (): BureauResultRow => {
    switch (kind) {
      case 'cmap':
        return createCmapSampleCase();
      case 'nfisBap':
        return createBapNfisSampleRecord();
      case 'cibi':
        return createCibiSampleResult(cibi.creditType, cibi.financedAmount, cibi.installment);
      case 'cic':
        return createCicSampleContract();
      case 'loandex':
        return createLoandexSampleRecord();
      case 'pgfcExposure':
        return createPgfcSampleExposureRecord();
      default:
        return createLoandexSampleRecord();
    }
  };
  // CMAP and PGFC clean checks are genuinely single-record ("no case",
  // "no exposure") — don't fabricate a second identical no-record row.
  const effectiveCount = kind === 'cmap' || kind === 'pgfcExposure' ? 1 : count;
  return Array.from({ length: effectiveCount }, (_, i) => decorateBureauRow(make(), i));
}

// Maps a BureauFileKind to a mutation of the file array it owns. `'cibi'`
// lives on `cibiForm.reportFiles`; the rest are top-level `*Files` arrays.
function updateBureauFiles(
  review: ApplicationReview,
  kind: BureauFileKind,
  updater: (files: BureauReportFile[]) => BureauReportFile[]
): ApplicationReview {
  if (kind === 'cibi') {
    return { ...review, cibiForm: { ...review.cibiForm, reportFiles: updater(review.cibiForm.reportFiles) } };
  }
  const key = (
    {
      loandex: 'loandexFiles',
      cic: 'cicFiles',
      cmap: 'cmapFiles',
      nfisBap: 'nfisBapFiles',
      pgfcExposure: 'pgfcExposureFiles',
    } as const
  )[kind];
  return { ...review, [key]: updater(review[key]) };
}

// Factory (not a shared constant) so `resetReview()` gets a fresh object each
// call — reusing one constant reference across resets risks accidental
// mutation-sharing bugs if any setter ever mutated in place instead of
// spreading.
export function createInitialReview(): ApplicationReview {
  return {
    creditChecking: {
      documentUploaded: false,
      documentName: null,
      decision: 'pending',
      bureauFindingStatus: 'pending',
      bureauFindingBureau: null,
      bureauFindingReason: null,
      notes: '',
      decisionReason: '',
      officerRecommendation: '',
      justificationDocument: null,
      justificationText: '',
    },
    cibiForm: {
      firstName: '',
      middleName: '',
      lastName: '',
      dateOfBirth: '',
      gender: '',
      contactType: 'Mobile',
      contactNumber: '',
      addressRegion: '',
      addressProvince: '',
      addressCity: '',
      addressStreet: '',
      idType: '',
      idNumber: '',
      creditPurpose: '',
      creditType: '',
      financedAmount: '',
      terms: '',
      installment: '',
      submitted: false,
      reportFiles: [],
    },
    loandexFiles: [],
    cicFiles: [],
    cmapFiles: [],
    nfisBapFiles: [],
    pgfcExposureFiles: [],
    reconsideration: { notes: '', decision: 'pending' },
    negativeCreditReport: createInitialNegativeCreditReport(),
    callReport: {
      callReportApprovalStatus: 'not-submitted',
      callReportSubmittedAt: null,
      callReportApprovedAt: null,
      callReportApprovedBy: null,
      decisionReason: '',
      revisionReason: '',
      revisionRequestedAt: null,

      interactionType: '',
      callVisitDate: '',
      callTime: '',
      interviewedPerson: '',
      relationshipToBorrower: '',
      identityStatus: '',
      identityBasis: [],
      identityBasisOther: '',

      validation: createEmptyValidation(),
      materialChangesNotes: '',

      identityAuthorizedRepChangedTo: '',
      identityAuthorizedRepChangeReason: '',

      loanFacilityChangedTo: '',
      loanFacilityChangeReason: '',

      loanPurposeChangedTo: '',
      loanPurposeOtherText: '',
      workingCapitalUse: '',
      workingCapitalUseOtherText: '',
      loanTakeOutInfo: createEmptyLoanTakeOutInfo(),

      primaryRepaymentSourceChangedTo: '',
      repaymentSourceOtherText: '',

      employerBusinessNameChanged: '',
      employmentBusinessAddressChanged: '',
      declaredMonthlyIncomeChanged: '',
      employmentBusinessTenureChanged: '',
      businessEmploymentOtherChange: '',

      existingLoanRows: [],

      residenceBusinessAddressChangedTo: '',
      residenceBusinessAddressChangeReason: '',

      collateralDeclarationChangedTo: [],
      collateralDeclarationOtherText: '',

      comakerChanges: [],
      comakers: [],

      amlIsPep: '',
      amlIsPgfcRelatedParty: '',
      amlHasExistingLoans: '',
      amlPaymentHistory: '',
      amlHasReturnedChecks: '',
      amlHasPastDueObligations: '',

      understandingLevel: '',
      termsUnderstood: [],
      concernsClarifications: '',

      originalRequestedAmount: '',
      proposalInterestRate: '',
      proposalInterestRateBasis: '',
      proposedFacilityProduct: '',
      requiredDocSet: '',
      proposalComputationType: '',
      proposalComputationTypeOther: '',
      proposedLoanAmount: '',
      estimatedMonthlyAmortization: '',
      proposedLoanTermMonths: '',
      otherRequest: '',

      preliminaryRiskLevel: '',
      primaryRiskDrivers: [],
      callDisposition: '',
      reasonKeyCondition: '',

      aiSummary: '',
      aiExceptions: '',
      aiRecommendation: '',
      aoVsSystemVariance: '',
      varianceExplanation: '',

      accountOfficerName: '',
      accountOfficerDateTime: '',
    },
    requirementChecklist: {
      documents: createInitialRequirementDocuments(),
      // Seeded with starting property/TCT groups (matching
      // createInitialRequirementDocuments()'s pre-populated sample data
      // pattern) rather than starting empty — an empty appraisalGroups
      // array is a valid "no real estate collateral yet" state the officer
      // can still reach via "Remove Property", but a fresh session
      // shouldn't start there. Two of each collateral kind (Real Estate,
      // Chattel, Machineries) — a brand-new session (no localStorage yet)
      // already has two groups per Appraisal Report kind to test multiple
      // collaterals of the same kind, not just one of each.
      appraisalGroups: [
        createAppraisalGroup('TCT-2024-00981', 'real-estate', true),
        createAppraisalGroup('TCT-2024-01147', 'real-estate', true),
        createAppraisalGroup('CR-2024-55213', 'chattel', true),
        createAppraisalGroup('CR-2024-67840', 'chattel', true),
        createAppraisalGroup('MACH-2024-30291', 'machineries', true),
        createAppraisalGroup('MACH-2024-48562', 'machineries', true),
      ],
      appraisalNotApplicable: false,
      collateralNotes: '',
      outreachMessages: [],
      documentRequests: [],
      endorsed: false,
      rejected: false,
      decisionReason: '',
    },
    creditInvestigation: createInitialCreditInvestigation(),
    appraisal: createInitialAppraisal(),
    cashFlowStatement: createInitialCashFlowStatement(),
    bankStatements: [],
    financialStatement: createInitialFinancialStatement(),
    financialStatementDetails: createInitialFinancialStatementDetails(),
    bankLoans: createInitialBankLoans(),
    financialHighlights: createInitialFinancialHighlights(),
    financialHighlightsRemarks: '',
    financialEvaluationOverview: createInitialFinancialOverview(),
    additionalFinancialFiles: [],
    creditScoring: createInitialCreditScoring(),
    creditApproval: createInitialCreditApproval(),
    presentation: createInitialPresentation(),
    reviewsApproval: createInitialReviewsApproval(),
    legal: createInitialLegal(),
    loanAvailment: createInitialLoanAvailment(),
    amortization: createInitialAmortization(),
    pnDisclosure: createInitialPnDisclosure(),
    releaseRequest: createInitialReleaseRequest(),
    financialReportApprovals: createInitialFinancialReportApprovals(),
    stepTimestamps: {},
    stepCompletedAt: {},
    decisionHistory: [],
    applicationProfile: createApplicationProfile(),
    borrowerProfile: createBorrowerProfile(),
  };
}

const initialState: AdminState = {
  adminUser: null,
  review: createInitialReview(),
  negativeList: [],
};

const AdminContext = createContext<AdminContextValue | null>(null);

function readStoredState(): AdminState {
  if (typeof window === 'undefined') return initialState;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const stored = JSON.parse(raw);
    // Merge one level into `review` too — a shallow top-level spread alone
    // would drop any review sub-key (e.g. cicUpload) added after a session
    // was already saved to localStorage, since the stored `review` object
    // would fully replace initialState.review instead of filling gaps in it.
    const storedReview = stored.review ?? {};

    return {
      ...initialState,
      ...stored,
      review: {
        ...initialState.review,
        ...storedReview,
        creditChecking: {
          ...initialState.review.creditChecking,
          ...storedReview.creditChecking,
        },
        // Per-bureau file arrays: trust the stored array when present (it's a
        // list of user uploads, not a keyed default set), else the empty
        // initial. `reportFiles` lives inside cibiForm.
        cibiForm: {
          ...initialState.review.cibiForm,
          ...storedReview.cibiForm,
          reportFiles: Array.isArray(storedReview.cibiForm?.reportFiles)
            ? storedReview.cibiForm.reportFiles
            : [],
        },
        decisionHistory: Array.isArray(storedReview.decisionHistory) ? storedReview.decisionHistory : [],
        stepCompletedAt: storedReview.stepCompletedAt ?? {},
        applicationProfile: hydrateApplicationProfile(storedReview.applicationProfile),
        borrowerProfile: hydrateBorrowerProfile(storedReview.borrowerProfile),
        loandexFiles: Array.isArray(storedReview.loandexFiles) ? storedReview.loandexFiles : [],
        cicFiles: Array.isArray(storedReview.cicFiles) ? storedReview.cicFiles : [],
        cmapFiles: Array.isArray(storedReview.cmapFiles) ? storedReview.cmapFiles : [],
        nfisBapFiles: Array.isArray(storedReview.nfisBapFiles) ? storedReview.nfisBapFiles : [],
        pgfcExposureFiles: Array.isArray(storedReview.pgfcExposureFiles)
          ? storedReview.pgfcExposureFiles
          : [],
        callReport: (({ comakerChange: _legacy, ...callReport }) => ({
          ...initialState.review.callReport,
          ...callReport,
          comakerChanges: hydrateComakers(storedReview.callReport),
        }))((storedReview.callReport ?? {}) as Partial<CallReport> & { comakerChange?: unknown }),
        requirementChecklist: {
          ...initialState.review.requirementChecklist,
          ...storedReview.requirementChecklist,
          // Merge stored documents onto the fresh default set by `key`,
          // rather than trusting the stored array wholesale — a session
          // saved before a doc-list change (new keys added, or new fields
          // like uploadedBy/reviewed added to RequirementDoc) would
          // otherwise carry forward a stale/incomplete array missing them.
          documents: initialState.review.requirementChecklist.documents.map((defaultDoc) => {
            const storedDoc = storedReview.requirementChecklist?.documents?.find(
              (doc: RequirementDoc) => doc.key === defaultDoc.key
            );
            if (!storedDoc) return defaultDoc;
            const mergedDoc = { ...defaultDoc, ...storedDoc };
            const isSeededSample =
              mergedDoc.fileName === 'sample-local-pdf.pdf' ||
              mergedDoc.fileName?.endsWith('-sample.pdf');
            return isSeededSample
              ? {
                  ...mergedDoc,
                  fileName: 'sample-local-pdf.pdf',
                  fileUrl: '/assets/documents/sample-local-pdf.pdf',
                  // Seeded before it had a sample date (the epoch) — give it one.
                  uploadedAt: isEpoch(mergedDoc.uploadedAt) ? sampleUploadedAt() : mergedDoc.uploadedAt,
                }
              : mergedDoc;
          }),
          appraisalGroups: (() => {
            // Use whatever is stored as-is if present — an officer's own
            // added/removed/renamed TCT rows are real session state, not
            // something to merge against the default seed. A session with
            // no stored appraisalGroups at all (fresh/cleared) falls back
            // to today's default seed exactly, instead of topping up stale
            // seed numbers from a previous version of the seed on top of
            // it (which only ever grew the list across seed changes).
            const storedGroups: AppraisalTctGroup[] =
              storedReview.requirementChecklist?.appraisalGroups ?? initialState.review.requirementChecklist.appraisalGroups;
            return storedGroups.map((group: AppraisalTctGroup) => ({
              ...group,
              // Sessions stored before collateralType existed have no such
              // key at all — default them to 'real-estate' rather than
              // leaving it undefined, since every seed group before this
              // change was implicitly real estate.
              collateralType: group.collateralType ?? 'real-estate',
              documents: group.documents.map((doc) => {
                const isSeededSample =
                  doc.fileName === 'sample-local-pdf.pdf' || doc.fileName?.endsWith('-sample.pdf');
                return isSeededSample
                  ? {
                      ...doc,
                      fileName: 'sample-local-pdf.pdf',
                      fileUrl: '/assets/documents/sample-local-pdf.pdf',
                      uploadedAt: isEpoch(doc.uploadedAt) ? sampleUploadedAt() : doc.uploadedAt,
                    }
                  : doc;
              }),
            }));
          })(),
        },
        creditInvestigation: {
          ...initialState.review.creditInvestigation,
          ...storedReview.creditInvestigation,
          // Only ad-hoc custom rows live in this array now (see
          // createInitialCreditInvestigationDocuments) — carry forward
          // whatever custom rows were stored, dropping anything else.
          documents: (storedReview.creditInvestigation?.documents ?? []).filter(
            (doc: CreditInvestigationDoc) => doc.isCustom
          ),
          report: {
            ...initialState.review.creditInvestigation.report,
            ...storedReview.creditInvestigation?.report,
          },
        },
        appraisal: {
          ...initialState.review.appraisal,
          ...storedReview.appraisal,
          reportBundles: (storedReview.appraisal?.reportBundles ?? []).map((bundle: any) => {
            const tctGroupIds = bundle.tctGroupIds ?? [];
            // Old sessions stored the Real Estate report at `bundle.report`;
            // migrate it to `realEstateReport`. New sessions already have
            // `realEstateReport` directly.
            const storedRealEstate = bundle.realEstateReport ?? bundle.report ?? {};
            // Stored sessions from before the full Appraisal Report form
            // existed have no landTitles array at all (or one missing
            // entries for groups added since) — top it up by tctGroupId
            // the same way requirementChecklist.appraisalGroups is topped
            // up above, rather than trusting the stored array wholesale.
            const storedLandTitles = storedRealEstate.landTitles ?? [];
            const landTitles = tctGroupIds.map((tctGroupId: string) => ({
              ...createAppraisalReportLandTitle(tctGroupId),
              ...storedLandTitles.find((title: any) => title.tctGroupId === tctGroupId),
            }));
            return {
              id: bundle.id,
              tctGroupIds,
              appraiserType: bundle.appraiserType ?? null,
              appraiserName: bundle.appraiserName ?? null,
              targetCompletionDate: bundle.targetCompletionDate ?? null,
              feeNeeded: bundle.feeNeeded ?? null,
              feeAmount: bundle.feeAmount ?? '',
              feeDescription: bundle.feeDescription ?? '',
              feeRemarks: bundle.feeRemarks ?? '',
              feeApprovalStatus: bundle.feeApprovalStatus ?? 'not-submitted',
              feeDeclineReason: bundle.feeDeclineReason ?? '',
              feeSubmittedAt: bundle.feeSubmittedAt ?? null,
              feeApprovedAt: bundle.feeApprovedAt ?? null,
              feePayment: bundle.feePayment ?? createEmptyPaymentDetails(),
              realEstateReport: {
                dateReport: '',
                dateInspected: '',
                requestingOfficer: '',
                branch: '',
                accountName: '',
                accountAddress: '',
                registeredOwner: '',
                locationOfProperty: '',
                encumbrancesRemarks: '',
                streetFrontage: '',
                streetWidth: '',
                surfacing: '',
                averageDepth: '',
                approxShape: '',
                topography: '',
                neighborhood: '',
                presentUse: '',
                utilityPublicConveyance: '',
                utilityElectricity: '',
                utilityWater: '',
                utilityGasOthers: '',
                improvements: [createAppraisalImprovementEntry(), createAppraisalImprovementEntry(), createAppraisalImprovementEntry()],
                generalConstructionFeatures: '',
                particularDescriptions: [createAppraisalParticularEntry(), createAppraisalParticularEntry(), createAppraisalParticularEntry()],
                basisOfValuationComparables: [createBasisOfValuationComparable(), createBasisOfValuationComparable(), createBasisOfValuationComparable()],
                fairMarketValuePerSqm: '',
                fairMarketValueTotal: '',
                valuationRemarks: '',
                remarksAdditionalInfo: '',
                conditionsForAcceptance: [createAppraisalConditionEntry(), createAppraisalConditionEntry(), createAppraisalConditionEntry()],
                appraisedValue: '',
                roundedFigures: '',
                amountInWords: '',
                leasablePercent: '',
                leasableAmount: '',
                feeAttachments: [],
                attachmentFrontPhoto: null,
                attachmentLeftSidePhoto: null,
                attachmentRightSidePhoto: null,
                attachmentRearPhoto: null,
                fileName: null,
                fileUrl: null,
                uploadedAt: null,
                ...storedRealEstate,
                landTitles,
              },
              chattelReport: { ...createAppraisalChattelReport(), ...bundle.chattelReport },
              machineriesReport: { ...createAppraisalMachineriesReport(), ...bundle.machineriesReport },
            };
          }),
        },
        cashFlowStatement: {
          ...initialState.review.cashFlowStatement,
          ...storedReview.cashFlowStatement,
          otherLoans: storedReview.cashFlowStatement?.otherLoans ?? [],
        },
        // A list of officer-entered records — trust the stored array wholesale
        // (not a keyed default set), same as the bureau file arrays.
        // statementFileName/statementUploadedAt are backfilled per statement
        // for a session saved before they existed.
        bankStatements: Array.isArray(storedReview.bankStatements)
          ? storedReview.bankStatements.map((statement: BankStatement) => ({
              ...statement,
              statementFileName: statement.statementFileName ?? null,
              statementUploadedAt: statement.statementUploadedAt ?? null,
            }))
          : [],
        // Per-period deep merge so a session saved before a field was added
        // still fills the gap; guarantees all 5 period keys exist. The five
        // Periods follow FINANCIAL_PERIODS (stored periods outside it are
        // dropped, new ones start blank); the Balance Sheet moves from free-form line items to
        // the fixed rows (migrateLegacyBalanceSheet).
        financialStatement: FINANCIAL_PERIODS.reduce((acc, period) => {
          const stored = storedReview.financialStatement?.[period];
          const merged = { ...initialState.review.financialStatement[period], ...stored };
          acc[period] = {
            ...createBlankFinancialStatementPeriod(),
            ...Object.fromEntries(
              Object.entries(merged).filter(([key]) => key in createBlankFinancialStatementPeriod())
            ),
            balanceSheet: migrateLegacyBalanceSheet(stored),
          } as FinancialStatementPeriod;
          return acc;
        }, {} as FinancialStatement),
        financialStatementDetails: hydrateFinancialStatementDetails(
          storedReview.financialStatementDetails
        ),
        bankLoans: {
          ...initialState.review.bankLoans,
          ...storedReview.bankLoans,
          // Deep-merge each row over a blank row so a session saved before a
          // BankLoanRow field was added still fills the gap.
          bankRows: Array.isArray(storedReview.bankLoans?.bankRows)
            ? storedReview.bankLoans.bankRows.map((row: Partial<BankLoanRow>) => ({ ...createBankLoanRow(), ...row }))
            : [],
          pgfcRows: Array.isArray(storedReview.bankLoans?.pgfcRows)
            ? storedReview.bankLoans.pgfcRows.map((row: Partial<BankLoanRow>) => ({ ...createBankLoanRow(), ...row }))
            : [],
          proposed: {
            ...initialState.review.bankLoans.proposed,
            ...storedReview.bankLoans?.proposed,
          },
        },
        financialHighlights: FINANCIAL_PERIODS.reduce((acc, period) => {
          acc[period] = {
            ...initialState.review.financialHighlights[period],
            ...storedReview.financialHighlights?.[period],
          };
          return acc;
        }, {} as FinancialHighlights),
        financialHighlightsRemarks:
          typeof storedReview.financialHighlightsRemarks === 'string'
            ? storedReview.financialHighlightsRemarks
            : '',
        financialEvaluationOverview: hydrateFinancialOverview(storedReview.financialEvaluationOverview),
        additionalFinancialFiles: Array.isArray(storedReview.additionalFinancialFiles)
          ? storedReview.additionalFinancialFiles.map((file: AdditionalFinancialFile & { note?: string }) => ({
              ...file,
              // Migrate the pre-rename `note` field; default to '' so a stale
              // record without either key never yields `undefined`.
              remarks: file.remarks ?? file.note ?? '',
            }))
          : [],
        creditScoring: hydrateCreditScoring(storedReview.creditScoring),
        creditApproval: hydrateCreditApproval(storedReview.creditApproval),
        presentation: hydratePresentation(storedReview.presentation),
        reviewsApproval: hydrateReviewsApproval(storedReview.reviewsApproval),
        legal: hydrateLegal(storedReview.legal),
        loanAvailment: hydrateLoanAvailment((storedReview as { loanAvailment?: Partial<LoanAvailmentDraft> }).loanAvailment),
        amortization: hydrateAmortization((storedReview as { amortization?: Partial<AmortizationDraft> }).amortization),
        pnDisclosure: hydratePnDisclosure((storedReview as { pnDisclosure?: Partial<PnDisclosureDraft> }).pnDisclosure),
        releaseRequest: hydrateReleaseRequest((storedReview as { releaseRequest?: Partial<ReleaseRequestDraft> }).releaseRequest),
        financialReportApprovals: hydrateFinancialReportApprovals(
          (storedReview as { financialReportApprovals?: unknown }).financialReportApprovals
        ),
      },
    };
  } catch {
    return initialState;
  }
}

/** The Application Profile without the collateral a Reviews and Approval sample added (its agreed amendments). */
function removeSampleAmendments(profile: ApplicationProfile, draft: ReviewsApprovalDraft): ApplicationProfile {
  if (!draft.sampleData) return profile;
  const ids = new Set(draft.collateralAmendments.filter((item) => item.status === 'agreed').map((item) => item.id));
  return ids.size ? { ...profile, collaterals: profile.collaterals.filter((item) => !ids.has(item.id)) } : profile;
}

// `preview` (2026-12-17, the Reports page): an in-memory copy — it starts from the saved state but
// never writes back, so its sample fills don't touch the live application.
export function AdminProvider({ children, preview = false }: { children: React.ReactNode; preview?: boolean }) {
  const [state, setState] = useState<AdminState>(initialState);
  // One Annotation Fee changed by id (the change returns the fee itself when it does not apply).
  const updateAnnotation = (id: string, change: (fee: AnnotationFeeDraft) => AnnotationFeeDraft) =>
    setState((prev) => {
      const current = prev.review.legal;
      const fee = current.annotationFees.find((item) => item.id === id);
      const next = fee && change(fee);
      if (!fee || !next || next === fee) return prev;
      return { ...prev, review: { ...prev.review, legal: { ...current, annotationFees: current.annotationFees.map((item) => (item.id === id ? next : item)) } } };
    });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readStoredState());
    setHydrated(true);
  }, []);

  // Another tab saved (2026-12-03) — take its state, so this tab never acts on, or writes back,
  // a stale copy (e.g. the Legal page edits an Annotation Fee while Fee Approvals has it open).
  // The browser fires `storage` only in the other tabs and only when the value changed.
  useEffect(() => {
    if (preview) return undefined;
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) setState(readStoredState());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [preview]);

  useEffect(() => {
    if (!hydrated || preview) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated, preview]);

  // Stamp (or clear) each step's completion time as its outcome changes.
  useEffect(() => {
    if (!hydrated) return;
    const stepCompletedAt = syncStepCompletion(state.review, new Date().toISOString());
    if (stepCompletedAt !== state.review.stepCompletedAt) {
      setState((prev) => ({ ...prev, review: { ...prev.review, stepCompletedAt } }));
    }
  }, [state.review, hydrated]);

  // Updates the co-maker list and its CI-facing copy together.
  const setCallReportComakers = (update: (list: CallReportComaker[]) => CallReportComaker[]) =>
    setState((prev) => {
      const comakerChanges = update(prev.review.callReport.comakerChanges);
      return {
        ...prev,
        review: {
          ...prev.review,
          callReport: {
            ...prev.review.callReport,
            comakerChanges,
            comakers: toCiComakers(comakerChanges, prev.review.callReport.comakers),
          },
        },
      };
    });

  const value = useMemo<AdminContextValue>(
    () => ({
      ...state,
      hydrated,
      bureauResultRows: {
        cmapCases: state.review.cmapFiles.flatMap((f) => f.rows) as CmapCase[],
        bapNfisRecords: state.review.nfisBapFiles.flatMap((f) => f.rows) as BapNfisRecord[],
        cibiResults: state.review.cibiForm.reportFiles.flatMap((f) => f.rows) as CibiResult[],
        cicContracts: state.review.cicFiles.flatMap((f) => f.rows) as CicContract[],
        loandexRecords: state.review.loandexFiles.flatMap((f) => f.rows) as LoandexRecord[],
        pgfcExposureRecords: state.review.pgfcExposureFiles.flatMap((f) => f.rows) as PgfcExposureRecord[],
      },
      setAdminUser: (adminUser) => setState((prev) => ({ ...prev, adminUser })),
      setCreditChecking: (data) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, creditChecking: { ...prev.review.creditChecking, ...data } },
        })),
      setCibiForm: (data) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, cibiForm: { ...prev.review.cibiForm, ...data } },
        })),
      addBureauReportFiles: (kind, files) =>
        setState((prev) => {
          const cibi = {
            creditType: prev.review.cibiForm.creditType,
            financedAmount: prev.review.cibiForm.financedAmount,
            installment: prev.review.cibiForm.installment,
          };
          const uploadedAt = new Date().toISOString();
          const newEntries: BureauReportFile[] = files.map((f) => ({
            id: crypto.randomUUID(),
            fileName: f.fileName,
            fileData: f.fileData,
            uploadedAt,
            rows: seedBureauRows(kind, f.fileName, cibi),
          }));
          return {
            ...prev,
            review: updateBureauFiles(prev.review, kind, (existing) => [...existing, ...newEntries]),
          };
        }),
      replaceBureauReportFile: (kind, id, file) =>
        setState((prev) => {
          const cibi = {
            creditType: prev.review.cibiForm.creditType,
            financedAmount: prev.review.cibiForm.financedAmount,
            installment: prev.review.cibiForm.installment,
          };
          return {
            ...prev,
            review: updateBureauFiles(prev.review, kind, (existing) =>
              existing.map((entry) =>
                entry.id === id
                  ? {
                      ...entry,
                      fileName: file.fileName,
                      fileData: file.fileData,
                      uploadedAt: new Date().toISOString(),
                      // A replaced file is a new document — re-seed fresh rows.
                      rows: seedBureauRows(kind, file.fileName, cibi),
                    }
                  : entry
              )
            ),
          };
        }),
      removeBureauReportFile: (kind, id) =>
        setState((prev) => ({
          ...prev,
          review: updateBureauFiles(prev.review, kind, (existing) =>
            existing.filter((entry) => entry.id !== id)
          ),
        })),
      setApplicationProfile: (update) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, applicationProfile: update(prev.review.applicationProfile) },
        })),
      setBorrowerProfile: (data) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, borrowerProfile: { ...prev.review.borrowerProfile, ...data } },
        })),
      setDecisionHistory: (update) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, decisionHistory: update(prev.review.decisionHistory) },
        })),
      addDecisionHistory: (entry) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            decisionHistory: [
              ...prev.review.decisionHistory,
              { ...entry, id: crypto.randomUUID(), at: new Date().toISOString() },
            ],
          },
        })),
      setReconsideration: (data) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, reconsideration: { ...prev.review.reconsideration, ...data } },
        })),
      setNegativeCreditReport: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            negativeCreditReport: { ...prev.review.negativeCreditReport, ...data },
          },
        })),
      addNegativeReportEntry: (listKey, seedLabel = '') =>
        setState((prev) => {
          const newEntry: NegativeReportEntry = { id: crypto.randomUUID(), label: seedLabel, findings: '' };
          return {
            ...prev,
            review: {
              ...prev.review,
              negativeCreditReport: {
                ...prev.review.negativeCreditReport,
                [listKey]: [...prev.review.negativeCreditReport[listKey], newEntry],
              },
            },
          };
        }),
      updateNegativeReportEntry: (listKey, id, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            negativeCreditReport: {
              ...prev.review.negativeCreditReport,
              [listKey]: prev.review.negativeCreditReport[listKey].map((entry) =>
                entry.id === id ? { ...entry, ...data } : entry
              ),
            },
          },
        })),
      removeNegativeReportEntry: (listKey, id) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            negativeCreditReport: {
              ...prev.review.negativeCreditReport,
              [listKey]: prev.review.negativeCreditReport[listKey].filter((entry) => entry.id !== id),
            },
          },
        })),
      resetNegativeCreditReport: () =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, negativeCreditReport: createInitialNegativeCreditReport() },
        })),
      setCallReport: (data) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, callReport: { ...prev.review.callReport, ...data } },
        })),
      addExistingLoanRow: () =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            callReport: {
              ...prev.review.callReport,
              existingLoanRows: [...prev.review.callReport.existingLoanRows, createExistingLoanRow()],
            },
          },
        })),
      updateExistingLoanRow: (id, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            callReport: {
              ...prev.review.callReport,
              existingLoanRows: prev.review.callReport.existingLoanRows.map((row) =>
                row.id === id ? { ...row, ...data } : row
              ),
            },
          },
        })),
      removeExistingLoanRow: (id) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            callReport: {
              ...prev.review.callReport,
              existingLoanRows: prev.review.callReport.existingLoanRows.filter((row) => row.id !== id),
            },
          },
        })),
      // Co-makers: every change also refreshes the CI-facing `comakers` copy.
      addCallReportComaker: () => setCallReportComakers((list) => [...list, createComaker()]),
      updateCallReportComaker: (id, data) =>
        setCallReportComakers((list) => list.map((comaker) => (comaker.id === id ? { ...comaker, ...data } : comaker))),
      removeCallReportComaker: (id) => setCallReportComakers((list) => list.filter((comaker) => comaker.id !== id)),
      setCallReportComakerList: (list) => setCallReportComakers(() => list),
      setRequirementChecklist: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            requirementChecklist: { ...prev.review.requirementChecklist, ...data },
          },
        })),
      addAppraisalGroup: (tctNumber, collateralType) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            requirementChecklist: {
              ...prev.review.requirementChecklist,
              appraisalGroups: [
                ...prev.review.requirementChecklist.appraisalGroups,
                createAppraisalGroup(tctNumber, collateralType),
              ],
            },
          },
        })),
      removeAppraisalGroup: (groupId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            requirementChecklist: {
              ...prev.review.requirementChecklist,
              appraisalGroups: prev.review.requirementChecklist.appraisalGroups.filter(
                (group) => group.id !== groupId
              ),
            },
          },
        })),
      updateAppraisalGroupDoc: (groupId, docKey, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            requirementChecklist: {
              ...prev.review.requirementChecklist,
              appraisalGroups: prev.review.requirementChecklist.appraisalGroups.map((group) =>
                group.id !== groupId
                  ? group
                  : {
                      ...group,
                      documents: group.documents.map((doc) =>
                        doc.key === docKey ? { ...doc, ...data } : doc
                      ),
                    }
              ),
            },
          },
        })),
      addOutreachMessage: (message) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            requirementChecklist: {
              ...prev.review.requirementChecklist,
              outreachMessages: [
                ...prev.review.requirementChecklist.outreachMessages,
                { id: crypto.randomUUID(), sentAt: new Date().toISOString(), ...message },
              ],
            },
          },
        })),
      addDocumentRequestMessage: (message) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            requirementChecklist: {
              ...prev.review.requirementChecklist,
              documentRequests: [
                ...prev.review.requirementChecklist.documentRequests,
                { id: crypto.randomUUID(), sentAt: new Date().toISOString(), ...message },
              ],
            },
          },
        })),
      setCreditInvestigation: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditInvestigation: { ...prev.review.creditInvestigation, ...data },
          },
        })),
      setCiReport: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditInvestigation: {
              ...prev.review.creditInvestigation,
              report: { ...prev.review.creditInvestigation.report, ...data },
            },
          },
        })),
      setAppraisal: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: { ...prev.review.appraisal, ...data },
          },
        })),
      setCashFlowStatement: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            cashFlowStatement: { ...prev.review.cashFlowStatement, ...data },
          },
        })),
      submitFinancialReportForApproval: (part) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            financialReportApprovals: {
              ...prev.review.financialReportApprovals,
              [part]: {
                status: 'pending-approval',
                submittedAt: new Date().toISOString(),
                decidedAt: null,
                decidedBy: null,
                declineReason: null,
              },
            },
          },
        })),
      approveFinancialReport: (part, approverName) =>
        setState((prev) => {
          const current = prev.review.financialReportApprovals[part];
          if (current.status !== 'pending-approval') return prev;
          return {
            ...prev,
            review: {
              ...prev.review,
              financialReportApprovals: {
                ...prev.review.financialReportApprovals,
                [part]: { ...current, status: 'approved', decidedAt: new Date().toISOString(), decidedBy: approverName },
              },
            },
          };
        }),
      declineFinancialReport: (part, reason) =>
        setState((prev) => {
          const current = prev.review.financialReportApprovals[part];
          if (current.status !== 'pending-approval') return prev;
          return {
            ...prev,
            review: {
              ...prev.review,
              financialReportApprovals: {
                ...prev.review.financialReportApprovals,
                [part]: { ...current, status: 'declined', decidedAt: new Date().toISOString(), declineReason: reason },
              },
            },
          };
        }),
      resetFinancialReportApproval: (part) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            financialReportApprovals: {
              ...prev.review.financialReportApprovals,
              [part]: createInitialFinancialReportApprovals()[part],
            },
          },
        })),
      addCashFlowOtherLoan: () =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            cashFlowStatement: {
              ...prev.review.cashFlowStatement,
              otherLoans: [
                ...prev.review.cashFlowStatement.otherLoans,
                { id: crypto.randomUUID(), lender: '', monthlyAmortizationCombined: '', monthlyAmortizationBorrowerOnly: '' },
              ],
            },
          },
        })),
      removeCashFlowOtherLoan: (id) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            cashFlowStatement: {
              ...prev.review.cashFlowStatement,
              otherLoans: prev.review.cashFlowStatement.otherLoans.filter((loan) => loan.id !== id),
            },
          },
        })),
      updateCashFlowOtherLoan: (id, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            cashFlowStatement: {
              ...prev.review.cashFlowStatement,
              otherLoans: prev.review.cashFlowStatement.otherLoans.map((loan) =>
                loan.id === id ? { ...loan, ...data } : loan
              ),
            },
          },
        })),
      addBankStatement: (id) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            bankStatements: [...prev.review.bankStatements, createBankStatement(id)],
          },
        })),
      updateBankStatement: (id, data) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({ ...statement, ...data })),
        })),
      removeBankStatement: (id) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            bankStatements: prev.review.bankStatements.filter((statement) => statement.id !== id),
          },
        })),
      addBankStatementDeposit: (id) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({
            ...statement,
            deposits: [...statement.deposits, { id: crypto.randomUUID(), date: '', amount: '' }],
          })),
        })),
      updateBankStatementDeposit: (id, depositId, data) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({
            ...statement,
            deposits: statement.deposits.map((deposit) =>
              deposit.id === depositId ? { ...deposit, ...data } : deposit
            ),
          })),
        })),
      removeBankStatementDeposit: (id, depositId) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({
            ...statement,
            deposits: statement.deposits.filter((deposit) => deposit.id !== depositId),
          })),
        })),
      addBankStatementDailyBalance: (id) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({
            ...statement,
            dailyBalances: [
              ...statement.dailyBalances,
              { id: crypto.randomUUID(), periodFrom: '', periodTo: '', balance: '' },
            ],
          })),
        })),
      updateBankStatementDailyBalance: (id, balanceId, data) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({
            ...statement,
            dailyBalances: statement.dailyBalances.map((balance) =>
              balance.id === balanceId ? { ...balance, ...data } : balance
            ),
          })),
        })),
      removeBankStatementDailyBalance: (id, balanceId) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({
            ...statement,
            dailyBalances: statement.dailyBalances.filter((balance) => balance.id !== balanceId),
          })),
        })),
      uploadBankStatementFile: (id, fileName) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => {
            const isBlank =
              !statement.depositoryBank.trim() &&
              !statement.accountName.trim() &&
              !statement.accountNumber.trim() &&
              !statement.monthFrom &&
              !statement.monthTo &&
              statement.deposits.length === 0 &&
              statement.dailyBalances.length === 0;
            return {
              ...statement,
              ...(isBlank ? sampleBankStatementFields() : {}),
              statementFileName: fileName,
              statementUploadedAt: new Date().toISOString(),
            };
          }),
        })),
      // Clears the upload record only (filename + timestamp) — does not
      // revert the fields auto-fill already wrote, the same ruling CI
      // Report's own handleRemoveTranscript makes, since those are now just
      // regular editable fields the officer may have built on.
      removeBankStatementFile: (id) =>
        setState((prev) => ({
          ...prev,
          review: updateOneBankStatement(prev.review, id, (statement) => ({
            ...statement,
            statementFileName: null,
            statementUploadedAt: null,
          })),
        })),
      fillFinancialEvaluationSample: () =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            bankStatements: [createSampleBankStatement()],
            cashFlowStatement: createSampleCashFlowStatement(),
            financialStatement: createSampleFinancialStatement(),
            financialStatementDetails: {
              productLine: 'Wholesale and Retail Trade',
              amd: '',
              remarks: '<p>Financial statements reviewed for the five reporting periods.</p>',
              submittedAt: new Date().toISOString(),
            },
            bankLoans: createSampleBankLoans(),
            financialHighlights: createSampleFinancialHighlights(),
            financialHighlightsRemarks: '<p>Ratios and coverage metrics reviewed for the five reporting periods.</p>',
            financialEvaluationOverview: buildSampleFinancialOverview(),
            financialReportApprovals: createInitialFinancialReportApprovals(),
          },
        })),
      fillFinancialEvaluationGaps: () =>
        setState((prev) => {
          const { review } = prev;
          const blank = (part: FinancialReportPart) => !isFinancialReportPartFilled(part, review);
          const noBankLoans = !review.bankLoans.bankRows.length && !review.bankLoans.pgfcRows.length;
          return {
            ...prev,
            review: {
              ...review,
              ...(blank('financial-statement')
                ? {
                    financialStatement: createSampleFinancialStatement(),
                    financialStatementDetails: {
                      productLine: 'Wholesale and Retail Trade',
                      amd: '',
                      remarks: '<p>Financial statements reviewed for the five reporting periods.</p>',
                      submittedAt: new Date().toISOString(),
                    },
                  }
                : {}),
              ...(blank('financial-highlights')
                ? { financialHighlights: createSampleFinancialHighlights(), financialHighlightsRemarks: '<p>Ratios and coverage metrics reviewed for the five reporting periods.</p>' }
                : {}),
              ...(blank('cash-flow') ? { cashFlowStatement: createSampleCashFlowStatement(), bankStatements: review.bankStatements.length ? review.bankStatements : [createSampleBankStatement()] } : {}),
              ...(blank('overview') ? { financialEvaluationOverview: buildSampleFinancialOverview() } : {}),
              ...(noBankLoans ? { bankLoans: createSampleBankLoans() } : {}),
            },
          };
        }),
      clearFinancialEvaluationSample: () =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            bankStatements: [],
            cashFlowStatement: createInitialCashFlowStatement(),
            financialStatement: createInitialFinancialStatement(),
            financialStatementDetails: createInitialFinancialStatementDetails(),
            bankLoans: createInitialBankLoans(),
            financialHighlights: createInitialFinancialHighlights(),
            financialHighlightsRemarks: '',
            financialEvaluationOverview: createInitialFinancialOverview(),
            financialReportApprovals: createInitialFinancialReportApprovals(),
          },
        })),
      setFinancialStatementField: (period, field, value) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            financialStatement: {
              ...prev.review.financialStatement,
              [period]: { ...prev.review.financialStatement[period], [field]: value },
            },
          },
        })),
      markFinancialStatementBalanceSheetSaved: (period) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            financialStatement: {
              ...prev.review.financialStatement,
              [period]: { ...prev.review.financialStatement[period], balanceSheetSaved: true },
            },
          },
        })),
      setBalanceSheetValue: (period, key, value) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            financialStatement: {
              ...prev.review.financialStatement,
              [period]: {
                ...prev.review.financialStatement[period],
                balanceSheet: { ...prev.review.financialStatement[period].balanceSheet, [key]: value },
              },
            },
          },
        })),
      setFinancialStatementDetails: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            financialStatementDetails: patchFinancialStatementDetails(
              prev.review.financialStatementDetails,
              data
            ),
          },
        })),
      addBankLoanRow: (kind, data) =>
        setState((prev) => {
          const key = kind === 'bank' ? 'bankRows' : 'pgfcRows';
          return {
            ...prev,
            review: {
              ...prev.review,
              bankLoans: {
                ...prev.review.bankLoans,
                [key]: [...prev.review.bankLoans[key], { ...createBankLoanRow(), ...data }],
              },
            },
          };
        }),
      updateBankLoanRow: (kind, id, data) =>
        setState((prev) => {
          const key = kind === 'bank' ? 'bankRows' : 'pgfcRows';
          return {
            ...prev,
            review: {
              ...prev.review,
              bankLoans: {
                ...prev.review.bankLoans,
                [key]: prev.review.bankLoans[key].map((row) =>
                  row.id === id ? { ...row, ...data } : row
                ),
              },
            },
          };
        }),
      removeBankLoanRow: (kind, id) =>
        setState((prev) => {
          const key = kind === 'bank' ? 'bankRows' : 'pgfcRows';
          return {
            ...prev,
            review: {
              ...prev.review,
              bankLoans: {
                ...prev.review.bankLoans,
                [key]: prev.review.bankLoans[key].filter((row) => row.id !== id),
              },
            },
          };
        }),
      setPgfcProposedLoan: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            bankLoans: {
              ...prev.review.bankLoans,
              proposed: { ...prev.review.bankLoans.proposed, ...data },
            },
          },
        })),
      setFinancialHighlightsField: (period, field, value) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            financialHighlights: {
              ...prev.review.financialHighlights,
              [period]: { ...prev.review.financialHighlights[period], [field]: value },
            },
          },
        })),
      setFinancialEvaluationOverview: (update) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, financialEvaluationOverview: update(prev.review.financialEvaluationOverview) },
        })),
      setFinancialHighlightsRemarks: (value) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, financialHighlightsRemarks: value },
        })),
      addAdditionalFinancialFiles: (files) =>
        setState((prev) => {
          const uploadedAt = new Date().toISOString();
          return {
            ...prev,
            review: {
              ...prev.review,
              additionalFinancialFiles: [
                ...prev.review.additionalFinancialFiles,
                ...files.map((file) => ({
                  id: crypto.randomUUID(),
                  fileName: file.fileName,
                  fileData: file.fileData,
                  remarks: '',
                  uploadedAt,
                })),
              ],
            },
          };
        }),
      updateAdditionalFinancialFile: (id, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            additionalFinancialFiles: prev.review.additionalFinancialFiles.map((file) =>
              file.id === id ? { ...file, ...data } : file
            ),
          },
        })),
      removeAdditionalFinancialFile: (id) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            additionalFinancialFiles: prev.review.additionalFinancialFiles.filter(
              (file) => file.id !== id
            ),
          },
        })),
      setCreditScoringProfile: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: patchCreditScoringProfile(prev.review.creditScoring, data),
          },
        })),
      setCreditScoringRedFlag: (id, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: patchCreditScoringRedFlag(prev.review.creditScoring, id, data),
          },
        })),
      setCreditScoringCriterion: (id, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: patchCreditScoringCriterion(prev.review.creditScoring, id, data),
          },
        })),
      setCreditScoringOverlay: (id, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: patchCreditScoringOverlay(prev.review.creditScoring, id, data),
          },
        })),
      setCreditScoringFinalAssessment: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: patchCreditScoringFinalAssessment(prev.review.creditScoring, data),
          },
        })),
      reloadCreditScoringFromSource: (draft) =>
        setState((prev) => {
          if (isCreditScoringLocked(prev.review.creditScoring)) return prev;
          return { ...prev, review: { ...prev.review, creditScoring: hydrateCreditScoring(draft) } };
        }),
      fillCreditScoringSample: () =>
        setState((prev) => {
          if (isCreditScoringLocked(prev.review.creditScoring)) return prev;
          return {
            ...prev,
            review: {
              ...prev.review,
              creditScoring: buildSampleCreditScoring(prev.review.creditScoring),
            },
          };
        }),
      // Resets the whole scorecard, a submitted or decided one included.
      clearCreditScoringSample: () =>
        setState((prev) => ({ ...prev, review: { ...prev.review, creditScoring: createInitialCreditScoring() } })),
      submitCreditScoringForApproval: (snapshot) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: submitCreditScoringDraft(prev.review.creditScoring, snapshot),
          },
        })),
      approveCreditScoring: (approverName) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: approveCreditScoringDraft(prev.review.creditScoring, approverName, new Date().toISOString()),
          },
        })),
      declineCreditScoring: (reason) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditScoring: declineCreditScoringDraft(prev.review.creditScoring, reason, new Date().toISOString()),
          },
        })),
      setCreditApproval: (data) =>
        setState((prev) =>
          isCreditApprovalLocked(prev.review.creditApproval)
            ? prev
            : { ...prev, review: { ...prev.review, creditApproval: { ...prev.review.creditApproval, ...data } } }
        ),
      submitCreditApproval: (snapshot) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditApproval: submitCreditApprovalDraft(prev.review.creditApproval, snapshot, new Date().toISOString()),
          },
        })),
      decideCreditApproval: (decision, remarks, decidedBy) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditApproval: decideCreditApprovalDraft(
              prev.review.creditApproval,
              decision,
              remarks,
              decidedBy,
              new Date().toISOString()
            ),
          },
        })),
      fillCreditApprovalSample: (loanType, collateralIds) =>
        setState((prev) =>
          isCreditApprovalLocked(prev.review.creditApproval)
            ? prev
            : { ...prev, review: { ...prev.review, creditApproval: buildSampleCreditApproval(prev.review.creditApproval, loanType, collateralIds) } }
        ),
      // Resets the whole report, a submitted or decided one included.
      clearCreditApprovalSample: () =>
        setState((prev) => ({ ...prev, review: { ...prev.review, creditApproval: createInitialCreditApproval() } })),
      setPresentation: (data) =>
        setState((prev) => ({ ...prev, review: { ...prev.review, presentation: { ...prev.review.presentation, ...data } } })),
      setPresentationAttendee: (committee, id, data) =>
        setState((prev) => {
          const current = prev.review.presentation;
          const list = current.attendees[committee].map((attendee) =>
            attendee.id === id ? { ...attendee, ...data, updatedAt: new Date().toISOString() } : attendee
          );
          return { ...prev, review: { ...prev.review, presentation: { ...current, attendees: { ...current.attendees, [committee]: list } } } };
        }),
      addPresentationAttendee: (committee, name, position) =>
        setState((prev) => {
          // Name only (2026-12-02) — the position comes from the directory, blank for anyone else.
          const current = prev.review.presentation;
          // The attendees are set before Proceed (2026-12-10).
          if (!name.trim() || current.sentToVoteAt) return prev;
          const list = [...current.attendees[committee], createAttendee(position.trim(), true, name.trim())];
          return { ...prev, review: { ...prev.review, presentation: { ...current, attendees: { ...current.attendees, [committee]: list } } } };
        }),
      // Only attendees the manager added can be removed (the default roster stays).
      removePresentationAttendee: (committee, id) =>
        setState((prev) => {
          const current = prev.review.presentation;
          if (current.sentToVoteAt) return prev;
          const list = current.attendees[committee].filter((attendee) => attendee.id !== id || !attendee.added);
          return { ...prev, review: { ...prev.review, presentation: { ...current, attendees: { ...current.attendees, [committee]: list } } } };
        }),
      // Any attendee votes once the vote is open (Proceed — 2026-12-10) until the Result is recorded;
      // remarks are optional (2026-12-10).
      votePresentation: (committee, id, vote, remarks) =>
        setState((prev) => {
          const current = prev.review.presentation;
          const attendee = current.attendees[committee].find((item) => item.id === id);
          if (!votingOpen(current)) return prev;
          // Whoever votes attended — they are marked Present (2026-11-26).
          // Remarks are optional (2026-12-10).
          if (!attendee || !vote) return prev;
          const list = current.attendees[committee].map((item) =>
            item.id === id
              ? { ...item, availability: 'present' as const, vote, remarks: remarks.trim(), updatedAt: new Date().toISOString() }
              : item
          );
          return { ...prev, review: { ...prev.review, presentation: { ...current, attendees: { ...current.attendees, [committee]: list } } } };
        }),
      // Sample data is a demo — always available on the Presentation page (2026-11-26).
      fillPresentationSample: (officer) =>
        setState((prev) => {
          const committees = prev.review.creditApproval.approvalAuthority;
          return { ...prev, review: { ...prev.review, presentation: buildSamplePresentation(prev.review.presentation, committees, officer) } };
        }),
      fillPresentationSampleVotes: (officer) =>
        setState((prev) => {
          const committees = prev.review.creditApproval.approvalAuthority;
          return { ...prev, review: { ...prev.review, presentation: buildSampleVotes(prev.review.presentation, committees, officer) } };
        }),
      // Resets only a sample presentation — a real one (with real votes) is never wiped.
      clearPresentationSample: () =>
        setState((prev) => (prev.review.presentation.sampleData ? { ...prev, review: { ...prev.review, presentation: createInitialPresentation() } } : prev)),
      sendPresentationToVote: (by) =>
        setState((prev) => {
          const current = prev.review.presentation;
          if (!canSendToVote(current)) return prev;
          return { ...prev, review: { ...prev.review, presentation: { ...current, sentToVoteAt: new Date().toISOString(), sentToVoteBy: by } } };
        }),
      completePresentationThrough: (target, officer) =>
        setState((prev) => {
          const current = prev.review.presentation;
          const next = completeThrough(current, target, officer);
          return next === current ? prev : { ...prev, review: { ...prev.review, presentation: next } };
        }),
      submitPresentationLegalNotes: (by) =>
        setState((prev) => {
          const current = prev.review.presentation;
          if (!canSubmitLegalNotes(current)) return prev;
          return { ...prev, review: { ...prev.review, presentation: { ...current, legalNotesSubmittedAt: new Date().toISOString(), legalNotesSubmittedBy: by } } };
        }),
      decidePresentation: (decision, remarks, by) =>
        setState((prev) => {
          const current = prev.review.presentation;
          if (presentationStage(current) !== 'result' || current.decision) return prev;
          if (decision !== 'approved' && !canDecline(remarks)) return prev;
          return {
            ...prev,
            review: {
              ...prev.review,
              presentation: { ...current, decision, remarks: decision === 'approved' ? '' : remarks.trim(), deferAction: '', decidedAt: new Date().toISOString(), decidedBy: by },
            },
          };
        }),
      deferPresentationTo: (action, by) =>
        setState((prev) => {
          const current = prev.review.presentation;
          if (current.decision !== 'deferred' || current.deferAction) return prev;
          const now = new Date().toISOString();
          if (action === 'negative-list')
            return { ...prev, review: { ...prev.review, presentation: { ...current, deferAction: action, decidedAt: now, decidedBy: by } } };
          // Back to an earlier step: the Credit Approval is redone (Returned) and the Presentation
          // starts over when it comes back (the round kept).
          return {
            ...prev,
            review: {
              ...prev.review,
              creditApproval: {
                ...prev.review.creditApproval,
                decision: 'returned' as const,
                decisionRemarks: `Presentation deferred — ${action === 'credit-approval' ? 'back to the Credit Approval' : 'back to the Requirement Checklist'}: ${current.remarks}`,
                decidedAt: now,
                decidedBy: by ?? 'Presentation',
              },
              presentation: restartPresentation(current, action, now, by),
            },
          };
        }),
      addCollateralAmendment: (entry, by) =>
        setState((prev) => {
          if (!entry.type.trim() || !entry.refNo.trim()) return prev;
          const current = prev.review.reviewsApproval;
          const amendment: CollateralAmendment = {
            ...entry,
            id: newAttendeeId(),
            status: 'pending',
            remarks: '',
            addedAt: new Date().toISOString(),
            addedBy: by,
            decidedAt: null,
          };
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, collateralAmendments: [...current.collateralAmendments, amendment] } } };
        }),
      // Only additional collateral still waiting on the client can be edited or removed.
      updateCollateralAmendment: (id, entry) =>
        setState((prev) => {
          if (!entry.type.trim() || !entry.refNo.trim()) return prev;
          const current = prev.review.reviewsApproval;
          if (!current.collateralAmendments.some((item) => item.id === id && item.status === 'pending')) return prev;
          const collateralAmendments = current.collateralAmendments.map((item) => (item.id === id ? { ...item, ...entry } : item));
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, collateralAmendments } } };
        }),
      removeCollateralAmendment: (id) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          if (!current.collateralAmendments.some((item) => item.id === id && item.status === 'pending')) return prev;
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, collateralAmendments: current.collateralAmendments.filter((item) => item.id !== id) } } };
        }),
      // The client's decision (2026-12-10): Accepted (the page then proceeds to Legal), Deferred (the
      // Memorandum Approval opens) or Declined (a reason — the step ends; the page adds
      // the client to the Negative List); '' clears it. A Deferred one can change until the memo is
      // endorsed.
      respondReviewsApprovalClient: (response, remarks, by) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          const reason = remarks.trim();
          // Only Declined asks for a reason; a Deferred client's amendment goes in the memo's Request.
          const needsReason = response === 'declined';
          if (!canRespond(current) || (needsReason && !reason)) return prev;
          const now = new Date().toISOString();
          const next: ReviewsApprovalDraft = response
            ? { ...current, clientResponse: response, clientRemarks: needsReason ? reason : '', clientRespondedAt: now, clientRespondedBy: by }
            : { ...current, clientResponse: '', clientRemarks: '', clientRespondedAt: null, clientRespondedBy: null };
          const settled: ReviewsApprovalDraft = response === 'declined' ? { ...next, decision: 'declined', remarks: reason, decidedAt: now, decidedBy: by } : next;
          return { ...prev, review: { ...prev.review, reviewsApproval: settled } };
        }),
      setReviewsApprovalMemorandum: (fields) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          if (current.memorandum.submittedAt) return prev;
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, memorandum: { ...current.memorandum, ...fields } } } };
        }),
      setReviewsApprovalLetterFields: (fields) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          if (isSettled(current)) return prev;
          const approvalLetter = {
            ...current.approvalLetter,
            fields: fields ? { ...current.approvalLetter.fields, ...fields } : {},
            updatedAt: new Date().toISOString(),
          };
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, approvalLetter } } };
        }),
      setLoanAvailment: (fields, by) =>
        setState((prev) => {
          const current = prev.review.loanAvailment;
          if (current.submittedAt) return prev;
          const loanAvailment = { ...current, ...fields, requestedAt: current.requestedAt ?? new Date().toISOString(), preparedBy: current.preparedBy ?? by };
          return { ...prev, review: { ...prev.review, loanAvailment } };
        }),
      submitLoanAvailment: (by) =>
        setState((prev) => {
          const current = prev.review.loanAvailment;
          if (current.submittedAt || loanAvailmentMissing(current)) return prev;
          const loanAvailment = { ...current, submittedAt: new Date().toISOString(), submittedBy: by, approval: submittedApproval() };
          return { ...prev, review: { ...prev.review, loanAvailment } };
        }),
      fillLoanAvailmentSample: (source, officer) =>
        setState((prev) =>
          prev.review.loanAvailment.submittedAt
            ? prev
            : { ...prev, review: { ...prev.review, loanAvailment: sampleLoanAvailment(prev.review.loanAvailment, source, officer) } }
        ),
      clearLoanAvailmentSample: () =>
        setState((prev) => (prev.review.loanAvailment.sampleData ? { ...prev, review: { ...prev.review, loanAvailment: createInitialLoanAvailment() } } : prev)),
      setAmortization: (fields, by) =>
        setState((prev) => {
          const current = prev.review.amortization;
          if (current.submittedAt) return prev;
          const amortization = { ...current, ...fields, startedAt: current.startedAt ?? new Date().toISOString(), preparedBy: current.preparedBy ?? by };
          return { ...prev, review: { ...prev.review, amortization } };
        }),
      syncAmortizationSchedule: (schedule) =>
        setState((prev) => {
          const current = prev.review.amortization;
          if (current.submittedAt) return prev;
          return { ...prev, review: { ...prev.review, amortization: { ...current, schedule } } };
        }),
      submitAmortization: (by) =>
        setState((prev) => {
          const current = prev.review.amortization;
          if (current.submittedAt || !current.schedule) return prev;
          return { ...prev, review: { ...prev.review, amortization: { ...current, submittedAt: new Date().toISOString(), submittedBy: by, approval: submittedApproval() } } };
        }),
      fillAmortizationSample: (defaults, officer) =>
        setState((prev) =>
          prev.review.amortization.submittedAt
            ? prev
            : { ...prev, review: { ...prev.review, amortization: sampleAmortization(prev.review.amortization, defaults, officer) } }
        ),
      clearAmortizationSample: () =>
        setState((prev) => (prev.review.amortization.sampleData ? { ...prev, review: { ...prev.review, amortization: createInitialAmortization() } } : prev)),
      setPnDisclosure: (fields, by) =>
        setState((prev) => {
          const current = prev.review.pnDisclosure;
          if (current.submittedAt) return prev;
          const pnDisclosure = { ...current, ...fields, startedAt: current.startedAt ?? new Date().toISOString(), preparedBy: current.preparedBy ?? by };
          return { ...prev, review: { ...prev.review, pnDisclosure } };
        }),
      submitPnDisclosure: (by) =>
        setState((prev) => {
          const current = prev.review.pnDisclosure;
          if (current.submittedAt) return prev;
          return { ...prev, review: { ...prev.review, pnDisclosure: { ...current, submittedAt: new Date().toISOString(), submittedBy: by, approval: submittedApproval() } } };
        }),
      fillPnDisclosureSample: (amortizationDefaults, officer) =>
        setState((prev) => {
          if (prev.review.pnDisclosure.submittedAt) return prev;
          let { amortization } = prev.review;
          // The figures come from the schedule: a sample one when the officer hasn't started it — an
          // officer's own schedule is never touched. (Its approval isn't waited on here.)
          if (!amortization.startedAt && !amortization.submittedAt) amortization = sampleAmortization(amortization, amortizationDefaults, officer);
          return { ...prev, review: { ...prev.review, amortization, pnDisclosure: samplePnDisclosure(prev.review.pnDisclosure, officer) } };
        }),
      clearPnDisclosureSample: () =>
        setState((prev) => (prev.review.pnDisclosure.sampleData ? { ...prev, review: { ...prev.review, pnDisclosure: createInitialPnDisclosure() } } : prev)),
      setReleaseRequest: (fields, by) =>
        setState((prev) => {
          const current = prev.review.releaseRequest;
          if (current.submittedAt) return prev;
          const releaseRequest = { ...current, ...fields, startedAt: current.startedAt ?? new Date().toISOString(), preparedBy: current.preparedBy ?? by };
          return { ...prev, review: { ...prev.review, releaseRequest } };
        }),
      submitReleaseRequest: (by) =>
        setState((prev) => {
          const current = prev.review.releaseRequest;
          if (current.submittedAt) return prev;
          return { ...prev, review: { ...prev.review, releaseRequest: { ...current, submittedAt: new Date().toISOString(), submittedBy: by, approval: submittedApproval() } } };
        }),
      fillReleaseRequestSample: (amortizationDefaults, officer) =>
        setState((prev) => {
          if (prev.review.releaseRequest.submittedAt) return prev;
          let { amortization } = prev.review;
          // The figures come from the schedule: a sample one when the officer hasn't started it.
          if (!amortization.startedAt && !amortization.submittedAt) amortization = sampleAmortization(amortization, amortizationDefaults, officer);
          return { ...prev, review: { ...prev.review, amortization, releaseRequest: sampleReleaseRequest(prev.review.releaseRequest, officer) } };
        }),
      clearReleaseRequestSample: () =>
        setState((prev) => (prev.review.releaseRequest.sampleData ? { ...prev, review: { ...prev.review, releaseRequest: createInitialReleaseRequest() } } : prev)),
      checkLoanProcessing: (doc, by) =>
        setState((prev) => {
          const current = prev.review[doc];
          const approval = checkedApproval(current.approval, by, NOTED_DOCS.includes(doc));
          if (approval === current.approval) return prev;
          // Checked without the officer's Submit (decided at Report Approvals, 2026-12-29): it counts as
          // submitted, so the officer's form locks.
          const submitted = current.submittedAt ? {} : { submittedAt: approval.checkedAt, submittedBy: current.preparedBy ?? by };
          return { ...prev, review: { ...prev.review, [doc]: { ...current, ...submitted, approval } } };
        }),
      noteLoanProcessing: (doc, by) =>
        setState((prev) => {
          const current = prev.review[doc];
          return { ...prev, review: { ...prev.review, [doc]: { ...current, approval: notedApproval(current.approval, by) } } };
        }),
      approveLoanProcessing: (doc, by) =>
        setState((prev) => {
          const current = prev.review[doc];
          return { ...prev, review: { ...prev.review, [doc]: { ...current, approval: approvedApproval(current.approval, by) } } };
        }),
      // Return: the form reopens (no longer submitted) with the reason shown to the officer.
      returnLoanProcessing: (doc, by, reason) =>
        setState((prev) => {
          const current = prev.review[doc];
          const approval = returnedApproval(current.approval, by, reason);
          if (approval === current.approval) return prev;
          return { ...prev, review: { ...prev.review, [doc]: { ...current, approval, submittedAt: null, submittedBy: null } } };
        }),
      // Endorse: the Presentation's voters (every attendee, by committee) vote again, on the memo.
      endorseReviewsApprovalMemorandum: (by) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          const memo = current.memorandum;
          if (reviewsApprovalStage(current) !== 'memorandum' || memo.submittedAt || !memoReady(memo)) return prev;
          const memorandum = { ...memo, ...memoEndorsementStamp(by), submittedAt: new Date().toISOString(), submittedBy: by, attendees: memoAttendeesFrom(prev.review.presentation) };
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, memorandum } } };
        }),
      // A vote on the memo — open until everyone has voted (then it is Approved / Disapproved).
      voteReviewsApprovalMemorandum: (committee, attendeeId, vote, remarks) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          const memo = current.memorandum;
          if (!memo.submittedAt || isSettled(current) || reviewsApprovalStage(current) !== 'memorandum') return prev;
          // Remarks are optional (2026-12-10), like the Presentation's.
          const list = memo.attendees[committee].map((attendee) =>
            attendee.id === attendeeId ? { ...attendee, vote, remarks: remarks.trim(), updatedAt: new Date().toISOString() } : attendee
          );
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, memorandum: { ...memo, attendees: { ...memo.attendees, [committee]: list } } } } };
        }),
      simulateMemorandumOutcome: (outcome, officer) =>
        setState((prev) => ({
          ...prev,
          review: { ...prev.review, reviewsApproval: simulateMemorandumOutcome(prev.review.reviewsApproval, prev.review.presentation, outcome, officer) },
        })),
      fillMemorandumApprovalSample: (officer) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          // A simulation (2026-12-10): it works whatever the step's state — an ended step is reopened.
          if (current.memorandum.submittedAt) return prev;
          const now = new Date().toISOString();
          const sample = sampleMemoFields(officer, now.slice(0, 10));
          const filled = Object.fromEntries(
            Object.entries(sample).map(([key, value]) => {
              const own = current.memorandum[key as keyof typeof sample];
              return [key, own && own.replace(/<[^>]*>/g, '').trim() ? own : value];
            })
          ) as typeof sample;
          const memorandum = { ...current.memorandum, ...filled, submittedAt: now, submittedBy: officer, attendees: memoAttendeesFrom(prev.review.presentation) };
          const next: ReviewsApprovalDraft = {
            ...current,
            decision: '',
            remarks: '',
            decidedAt: null,
            decidedBy: null,
            clientResponse: 'deferred',
            clientRemarks: '',
            clientRespondedAt: current.clientResponse === 'deferred' ? current.clientRespondedAt : now,
            clientRespondedBy: current.clientResponse === 'deferred' ? current.clientRespondedBy : officer,
            memorandum,
            sampleData: true,
          };
          return { ...prev, review: { ...prev.review, reviewsApproval: next } };
        }),
      fillMemorandumSampleVotes: (outcome = 'approved') =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          if (!current.memorandum.submittedAt || isSettled(current) || reviewsApprovalStage(current) !== 'memorandum') return prev;
          return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, memorandum: buildSampleMemoVotes(current.memorandum, outcome) } } };
        }),
      // Retain Credit Approval — the memo was disapproved.
      retainReviewsApprovalCreditApproval: (by) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          if (reviewsApprovalStage(current) !== 'retain') return prev;
          return { ...prev, review: { ...prev.review, reviewsApproval: retainCreditApproval(current, new Date().toISOString(), by) } };
        }),
      // The loop (2026-12-10): the approved memo's collateral joins the Offered Collateral and the
      // Appraisal (a collateral row each, to assign an appraiser; the Appraisal is open again); the
      // Credit Approval goes back as Returned; the Presentation starts over; this step starts a new
      // round (restartForRevision keeps the round and its memo).
      proceedMemorandumTo: (target, by) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          if (reviewsApprovalStage(current) !== 'memo-approved') return prev;
          const now = new Date().toISOString();
          const subject = current.memorandum.subject.trim() || 'Requested amendment';
          const where = target === 'credit-approval' ? 'the Credit Approval' : 'the Requirement Checklist';
          return {
            ...prev,
            review: {
              ...prev.review,
              creditApproval: {
                ...prev.review.creditApproval,
                decision: 'returned' as const,
                decisionRemarks: `Memorandum approved in Reviews and Approval — back to ${where}: ${subject}`,
                decidedAt: now,
                decidedBy: by ?? 'Reviews and Approval',
              },
              presentation: createInitialPresentation(),
              reviewsApproval: restartForRevision(current, `Memorandum approved: ${subject} — back to ${where}`, now, by, target),
            },
          };
        }),
      // The step's outcome. Proceed to Legal — the client accepted and the signed Approval Letter is
      // uploaded (any collateral not yet endorsed joins the Offered Collateral). Approved Account Not
      // Availed — the client keeps neither the amendment nor the first terms (a reason).
      decideReviewsApproval: (decision, remarks, by) =>
        setState((prev) => {
          const current = prev.review.reviewsApproval;
          const now = new Date().toISOString();
          const reason = remarks.trim();
          if (isSettled(current)) return prev;
          if (decision === 'proceed-legal') {
            if (!canProceedToLegal(current)) return prev;
            const pending = pendingAmendments(current);
            const profile = prev.review.applicationProfile;
            const collaterals = [
              ...profile.collaterals,
              ...pending.map((item) => ({ id: item.id, type: item.type, refNo: item.refNo, marketValue: item.marketValue, location: item.location, locationParts: item.locationParts })),
            ];
            const collateralAmendments = current.collateralAmendments.map((item) => (item.status === 'pending' ? { ...item, status: 'agreed' as const, decidedAt: now } : item));
            const decided: ReviewsApprovalDraft = { ...current, decision, remarks: '', decidedAt: now, decidedBy: by, collateralAmendments };
            return { ...prev, review: { ...prev.review, applicationProfile: { ...profile, collaterals }, reviewsApproval: decided } };
          }
          if (decision === 'not-availed') {
            if (!reason || reviewsApprovalStage(current) !== 'retain') return prev;
            return { ...prev, review: { ...prev.review, reviewsApproval: { ...current, decision, remarks: reason, decidedAt: now, decidedBy: by } } };
          }
          return prev;
        }),
      // Fill with Sample Data (2026-12-10): the open form filled where the step stands — the memo's
      // form while it is a draft, the collateral once the memo is approved; never starts over.
      fillReviewsApprovalSample: (officer) =>
        setState((prev) => ({ ...prev, review: { ...prev.review, reviewsApproval: fillReviewsApprovalSampleInPlace(prev.review.reviewsApproval, officer) } })),
      clearReviewsApprovalSample: () =>
        setState((prev) =>
          prev.review.reviewsApproval.sampleData
            ? {
                ...prev,
                review: {
                  ...prev.review,
                  applicationProfile: removeSampleAmendments(prev.review.applicationProfile, prev.review.reviewsApproval),
                  // Earlier rounds (Endorse to Appraisal, Retain Credit Approval) are real history — kept.
                  reviewsApproval: { ...createInitialReviewsApproval(), revisions: prev.review.reviewsApproval.revisions, retentions: prev.review.reviewsApproval.retentions },
                },
              }
            : prev
        ),
      // Legal — Generate (or regenerate while Generated; not once it is out for signing).
      generateLegalDocument: (key, fields) =>
        setState((prev) => {
          const current = prev.review.legal;
          // The shared generator's steps (legal-state.ts) — the Approval Letter uses them too.
          const doc = current.documents[key] ?? createLegalDoc(key);
          const next = generateDoc(doc, fields, new Date().toISOString());
          if (next === doc) return prev;
          return { ...prev, review: { ...prev.review, legal: { ...current, documents: { ...current.documents, [key]: next } } } };
        }),
      // For Document Signing — only once every requested document is generated.
      markLegalForSigning: () =>
        setState((prev) => {
          const current = prev.review.legal;
          const rows = legalRows(current, prev.review.creditApproval.legalDocuments);
          if (!allGenerated(rows)) return prev;
          const now = new Date().toISOString();
          const documents = { ...current.documents };
          rows.forEach((row) => {
            if (row.status === 'generated') documents[row.key as LegalDocument] = sendDocForSigning(row, now);
          });
          return { ...prev, review: { ...prev.review, legal: { ...current, documents } } };
        }),
      uploadSignedLegalDocument: (key, fileName, fileData) =>
        setState((prev) => {
          const current = prev.review.legal;
          const doc = current.documents[key];
          if (!doc || doc.status !== 'for-signing') return prev;
          const next = uploadSignedDoc(doc, fileName, fileData, new Date().toISOString());
          return { ...prev, review: { ...prev.review, legal: { ...current, documents: { ...current.documents, [key]: next } } } };
        }),
      // Annotation Fees (one per annotation). Create — selected collateral of one type, none of it
      // already annotated; resubmit — a declined one, fixed.
      createAnnotationFee: (data) =>
        setState((prev) => {
          const current = prev.review.legal;
          const collaterals = prev.review.applicationProfile.collaterals.filter((item) => data.collateralIds.includes(item.id));
          const taken = annotatedCollateralIds(current.annotationFees);
          if (!collaterals.length || collaterals.length !== data.collateralIds.length) return prev;
          if (collaterals.some((item) => taken.has(item.id) || item.type !== collaterals[0].type)) return prev;
          if (!data.propertyDescription.trim() || !(Number(data.loanAmount) > 0)) return prev;
          const fee = {
            ...createAnnotationFee(newAnnotationId()),
            ...data,
            collateralType: collaterals[0].type,
            status: 'pending-approval' as const,
            submittedAt: new Date().toISOString(),
          };
          return { ...prev, review: { ...prev.review, legal: { ...current, annotationFees: [...current.annotationFees, fee] } } };
        }),
      // Editable until approved (2026-12-03): For Approval — the queued request is updated in place
      // (stays For Approval); Declined — Re-encode resubmits it. Approved and later are locked.
      // Each save bumps `revision`. An edit while For Approval keeps it For Approval and records
      // what changed (`lastEdit`, shown to the approver); nothing changed → nothing saved.
      resubmitAnnotationFee: (id, data) =>
        updateAnnotation(id, (fee) => {
          if (fee.status === 'approved' || !data.propertyDescription.trim() || !(Number(data.loanAmount) > 0)) return fee;
          const now = new Date().toISOString();
          if (fee.status === 'pending-approval') {
            const changes = annotationChanges(fee, data);
            if (!changes.length) return fee;
            return { ...fee, ...data, revision: fee.revision + 1, lastEdit: { at: now, changes } };
          }
          return { ...fee, ...data, status: 'pending-approval', declineReason: '', submittedAt: now, revision: fee.revision + 1, lastEdit: null };
        }),
      // Approve / Decline only the revision the approver saw (the conflict guard, 2026-12-03).
      approveAnnotationFee: (id, revision) =>
        updateAnnotation(id, (fee) =>
          fee.status === 'pending-approval' && (revision === undefined || revision === fee.revision) ? { ...fee, status: 'approved', approvedAt: new Date().toISOString() } : fee
        ),
      // Declined — back to the Legal page to fix and resubmit (a reason required).
      declineAnnotationFee: (id, reason, revision) =>
        updateAnnotation(id, (fee) =>
          fee.status === 'pending-approval' && reason.trim() && (revision === undefined || revision === fee.revision) ? { ...fee, status: 'declined', declineReason: reason.trim() } : fee
        ),
      setAnnotationFeePayment: (id, data) =>
        updateAnnotation(id, (fee) => (fee.status === 'approved' ? { ...fee, payment: { ...fee.payment, ...data } } : fee)),
      markAnnotationFeeAsPaid: (id) =>
        updateAnnotation(id, (fee) =>
          fee.status === 'approved' && fee.payment.submittedAt ? { ...fee, payment: { ...fee.payment, paidAt: new Date().toISOString() } } : fee
        ),
      // Docs in Order needs every document Signed and the annotation fees done (every title
      // annotated, every fee Paid — 2026-12-04); For Deviation / Incomplete need remarks.
      decideLegal: (decision, remarks, by) =>
        setState((prev) => {
          const current = prev.review.legal;
          const rows = legalRows(current, prev.review.creditApproval.legalDocuments);
          const annotation = annotationPending(current.annotationFees, prev.review.applicationProfile.collaterals.map((item) => item.id));
          if (!canDecide(decision, rows, remarks, annotation)) return prev;
          return {
            ...prev,
            review: { ...prev.review, legal: { ...current, decision, remarks: remarks.trim(), decidedAt: new Date().toISOString(), decidedBy: by } },
          };
        }),
      // Exactly the sample's documents (2026-12-04: the ones fitting the sample collateral while still
      // in loan processing — no Promissory Note), set on the Credit Approval too.
      fillLegalSample: (context, officer) =>
        setState((prev) => {
          const requested = [...SAMPLE_LEGAL_DOCUMENTS];
          // Several titles to annotate (2026-12-03): the sample collateral not yet on the profile.
          const profile = prev.review.applicationProfile;
          const have = new Set(profile.collaterals.map((item) => item.id));
          const collaterals = [...profile.collaterals, ...SAMPLE_LEGAL_COLLATERALS.filter((item) => !have.has(item.id))];
          return {
            ...prev,
            review: {
              ...prev.review,
              creditApproval: { ...prev.review.creditApproval, legalDocuments: requested },
              applicationProfile: { ...profile, collaterals },
              legal: buildSampleLegal(requested, context, officer, collaterals),
            },
          };
        }),
      // Resets only a sample — real legal work is never wiped.
      // Also takes the sample's collateral back off the Offered Collateral.
      clearLegalSample: () =>
        setState((prev) => {
          if (!prev.review.legal.sampleData) return prev;
          const profile = prev.review.applicationProfile;
          const collaterals = profile.collaterals.filter((item) => !item.id.startsWith(SAMPLE_LEGAL_COLLATERAL_PREFIX));
          return { ...prev, review: { ...prev.review, applicationProfile: { ...profile, collaterals }, legal: createInitialLegal() } };
        }),
      createAppraisalReportBundle: (tctGroupIds, appraiserType, appraiserName, targetCompletionDate, fee) =>
        setState((prev) => {
          const bundle = createAppraisalReportBundle(
            tctGroupIds,
            appraiserType,
            appraiserName,
            targetCompletionDate,
            fee
          );
          return {
            ...prev,
            review: {
              ...prev.review,
              appraisal: {
                ...prev.review.appraisal,
                reportBundles: [...prev.review.appraisal.reportBundles, bundle],
              },
              requirementChecklist: {
                ...prev.review.requirementChecklist,
                appraisalGroups: prev.review.requirementChecklist.appraisalGroups.map((group) =>
                  tctGroupIds.includes(group.id) ? { ...group, reportId: bundle.id } : group
                ),
              },
            },
          };
        }),
      setAppraisalBundleAppraiserType: (bundleId, appraiserType) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) => {
                if (bundle.id !== bundleId) return bundle;
                const blank = createAppraisalReportBundle(bundle.tctGroupIds, appraiserType, null, null);
                return {
                  ...bundle,
                  appraiserType,
                  realEstateReport: blank.realEstateReport,
                  chattelReport: blank.chattelReport,
                  machineriesReport: blank.machineriesReport,
                };
              }),
            },
          },
        })),
      setAppraisalBundleFee: (bundleId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId ? bundle : { ...bundle, ...data }
              ),
            },
          },
        })),
      submitAppraisalBundleFeeForApproval: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      feeApprovalStatus: 'pending-approval',
                      feeDeclineReason: '',
                      feeSubmittedAt: new Date().toISOString(),
                      feeApprovedAt: null,
                    }
              ),
            },
          },
        })),
      approveAppraisalBundleFee: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : { ...bundle, feeApprovalStatus: 'approved', feeApprovedAt: new Date().toISOString() }
              ),
            },
          },
        })),
      declineAppraisalBundleFee: (bundleId, reason) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      feeApprovalStatus: 'declined',
                      feeDeclineReason: reason,
                      // A declined bundle's payment record (if any was
                      // somehow entered while pending) doesn't apply to
                      // whatever gets resubmitted/approved next — same
                      // reset every other per-bundle fee field gets on
                      // decline/resubmit.
                      feePayment: createEmptyPaymentDetails(),
                    }
              ),
            },
          },
        })),
      resetAppraisalBundleFees: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      feeNeeded: null,
                      feeAmount: '',
                      feeDescription: '',
                      feeRemarks: '',
                      feeApprovalStatus: 'not-submitted',
                      feeDeclineReason: '',
                      feeSubmittedAt: null,
                      feeApprovedAt: null,
                      feePayment: createEmptyPaymentDetails(),
                    }
              ),
            },
          },
        })),
      resetAppraisalBundleReport: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : { ...bundle, realEstateReport: createBlankAppraisalReport(bundle.tctGroupIds) }
              ),
            },
          },
        })),
      setAppraisalBundleFeePayment: (bundleId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId ? bundle : { ...bundle, feePayment: { ...bundle.feePayment, ...data } }
              ),
            },
          },
        })),
      markAppraisalBundleFeeAsPaid: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : { ...bundle, feePayment: { ...bundle.feePayment, paidAt: new Date().toISOString() } }
              ),
            },
          },
        })),
      setCiFeePayment: (data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditInvestigation: {
              ...prev.review.creditInvestigation,
              ciFeePayment: { ...prev.review.creditInvestigation.ciFeePayment, ...data },
            },
          },
        })),
      markCiFeeAsPaid: () =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditInvestigation: {
              ...prev.review.creditInvestigation,
              ciFeePayment: {
                ...prev.review.creditInvestigation.ciFeePayment,
                paidAt: new Date().toISOString(),
              },
            },
          },
        })),
      setAppraisalBundleReport: (bundleId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : { ...bundle, realEstateReport: { ...bundle.realEstateReport, ...data } }
              ),
            },
          },
        })),
      setAppraisalBundleLandTitle: (bundleId, tctGroupId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      realEstateReport: {
                        ...bundle.realEstateReport,
                        landTitles: bundle.realEstateReport.landTitles.map((title) =>
                          title.tctGroupId !== tctGroupId ? title : { ...title, ...data }
                        ),
                      },
                    }
              ),
            },
          },
        })),
      addAppraisalBundleComparable: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      realEstateReport: {
                        ...bundle.realEstateReport,
                        basisOfValuationComparables: [
                          ...bundle.realEstateReport.basisOfValuationComparables,
                          createBasisOfValuationComparable(),
                        ],
                      },
                    }
              ),
            },
          },
        })),
      updateAppraisalBundleComparable: (bundleId, comparableId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      realEstateReport: {
                        ...bundle.realEstateReport,
                        basisOfValuationComparables: bundle.realEstateReport.basisOfValuationComparables.map(
                          (comparable) => (comparable.id !== comparableId ? comparable : { ...comparable, ...data })
                        ),
                      },
                    }
              ),
            },
          },
        })),
      removeAppraisalBundleComparable: (bundleId, comparableId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      realEstateReport: {
                        ...bundle.realEstateReport,
                        basisOfValuationComparables: bundle.realEstateReport.basisOfValuationComparables.filter(
                          (comparable) => comparable.id !== comparableId
                        ),
                      },
                    }
              ),
            },
          },
        })),
      setAppraisalBundleChattelReport: (bundleId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : { ...bundle, chattelReport: { ...bundle.chattelReport, ...data } }
              ),
            },
          },
        })),
      setAppraisalChecklistItem: (bundleId, listKey, itemId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      chattelReport: {
                        ...bundle.chattelReport,
                        [listKey]: bundle.chattelReport[listKey].map((item) =>
                          item.id !== itemId ? item : { ...item, ...data }
                        ),
                      },
                    }
              ),
            },
          },
        })),
      setAppraisalConditionItem: (bundleId, itemId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      chattelReport: {
                        ...bundle.chattelReport,
                        generalCondition: bundle.chattelReport.generalCondition.map((item) =>
                          item.id !== itemId ? item : { ...item, ...data }
                        ),
                      },
                    }
              ),
            },
          },
        })),
      setAppraisalFunctionItem: (bundleId, itemId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      chattelReport: {
                        ...bundle.chattelReport,
                        instrumentPanelLighting: bundle.chattelReport.instrumentPanelLighting.map((item) =>
                          item.id !== itemId ? item : { ...item, ...data }
                        ),
                      },
                    }
              ),
            },
          },
        })),
      addAppraisalMarketSurveyEntry: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      chattelReport: {
                        ...bundle.chattelReport,
                        marketSurvey: [
                          ...bundle.chattelReport.marketSurvey,
                          createAppraisalMarketSurveyEntry(),
                        ],
                      },
                    }
              ),
            },
          },
        })),
      updateAppraisalMarketSurveyEntry: (bundleId, entryId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      chattelReport: {
                        ...bundle.chattelReport,
                        marketSurvey: bundle.chattelReport.marketSurvey.map((entry) =>
                          entry.id !== entryId ? entry : { ...entry, ...data }
                        ),
                      },
                    }
              ),
            },
          },
        })),
      removeAppraisalMarketSurveyEntry: (bundleId, entryId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      chattelReport: {
                        ...bundle.chattelReport,
                        marketSurvey: bundle.chattelReport.marketSurvey.filter(
                          (entry) => entry.id !== entryId
                        ),
                      },
                    }
              ),
            },
          },
        })),
      setAppraisalBundleMachineriesReport: (bundleId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : { ...bundle, machineriesReport: { ...bundle.machineriesReport, ...data } }
              ),
            },
          },
        })),
      addAppraisalMachineryEntry: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      machineriesReport: {
                        ...bundle.machineriesReport,
                        machineries: [
                          ...bundle.machineriesReport.machineries,
                          createAppraisalMachineryEntry(),
                        ],
                      },
                    }
              ),
            },
          },
        })),
      updateAppraisalMachineryEntry: (bundleId, entryId, data) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      machineriesReport: {
                        ...bundle.machineriesReport,
                        machineries: bundle.machineriesReport.machineries.map((entry) =>
                          entry.id !== entryId ? entry : { ...entry, ...data }
                        ),
                      },
                    }
              ),
            },
          },
        })),
      removeAppraisalMachineryEntry: (bundleId, entryId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) =>
                bundle.id !== bundleId
                  ? bundle
                  : {
                      ...bundle,
                      machineriesReport: {
                        ...bundle.machineriesReport,
                        machineries: bundle.machineriesReport.machineries.filter(
                          (entry) => entry.id !== entryId
                        ),
                      },
                    }
              ),
            },
          },
        })),
      deleteAppraisalReportBundle: (bundleId) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.filter((bundle) => bundle.id !== bundleId),
            },
            requirementChecklist: {
              ...prev.review.requirementChecklist,
              appraisalGroups: prev.review.requirementChecklist.appraisalGroups.map((group) =>
                group.reportId === bundleId ? { ...group, reportId: null } : group
              ),
            },
          },
        })),
      clearAllAppraisalBundleReports: () =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            appraisal: {
              ...prev.review.appraisal,
              reportBundles: prev.review.appraisal.reportBundles.map((bundle) => ({
                ...bundle,
                realEstateReport: {
                  ...bundle.realEstateReport,
                  uploadedAt: null,
                  fileName: null,
                  fileUrl: null,
                },
                chattelReport: { ...bundle.chattelReport, uploadedAt: null, fileAttachments: [] },
                machineriesReport: { ...bundle.machineriesReport, uploadedAt: null, fileAttachments: [] },
              })),
            },
          },
        })),
      addCreditInvestigationDocument: (label, uploadedBy, file) =>
        setState((prev) => {
          const newDoc: CreditInvestigationDoc = {
            key: crypto.randomUUID(),
            status: 'verified',
            aiNote: 'Reviewed, no issues found.',
            fileName: file.fileName,
            fileUrl: file.fileUrl,
            uploadedAt: new Date().toISOString(),
            uploadedBy,
            remarks: '',
            reviewed: false,
            isCustom: true,
            label,
          };
          return {
            ...prev,
            review: {
              ...prev.review,
              creditInvestigation: {
                ...prev.review.creditInvestigation,
                documents: [...prev.review.creditInvestigation.documents, newDoc],
              },
            },
          };
        }),
      removeCreditInvestigationDocument: (key) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditInvestigation: {
              ...prev.review.creditInvestigation,
              documents: prev.review.creditInvestigation.documents.filter((doc) => doc.key !== key),
            },
          },
        })),
      addCiOutreachMessage: (message) =>
        setState((prev) => ({
          ...prev,
          review: {
            ...prev.review,
            creditInvestigation: {
              ...prev.review.creditInvestigation,
              outreachMessages: [
                ...prev.review.creditInvestigation.outreachMessages,
                { id: crypto.randomUUID(), sentAt: new Date().toISOString(), ...message },
              ],
            },
          },
        })),
      markStepEntered: (step) =>
        setState((prev) => {
          if (prev.review.stepTimestamps[step]) return prev;
          return {
            ...prev,
            review: {
              ...prev.review,
              stepTimestamps: {
                ...prev.review.stepTimestamps,
                [step]: new Date().toISOString(),
              },
            },
          };
        }),
      addToNegativeList: (entry) =>
        setState((prev) => {
          if (prev.negativeList.some((item) => item.email === entry.email)) return prev;
          return {
            ...prev,
            negativeList: [...prev.negativeList, { ...entry, recordedAt: new Date().toISOString() }],
          };
        }),
      fillNegativeListSample: () =>
        setState((prev) => {
          const known = new Set(prev.negativeList.map((item) => item.email));
          const now = Date.now();
          const added = SAMPLE_NEGATIVE_LIST.filter((item) => !known.has(item.email)).map(({ hoursAgo, ...item }) => ({
            ...item,
            recordedAt: new Date(now - hoursAgo * 60 * 60 * 1000).toISOString(),
            sample: true,
          }));
          return added.length ? { ...prev, negativeList: [...prev.negativeList, ...added] } : prev;
        }),
      clearNegativeListSample: () => setState((prev) => ({ ...prev, negativeList: prev.negativeList.filter((item) => !item.sample) })),
      // Clears only the review state (CIBI form, bureau uploads, decisions,
      // step timestamps) back to a blank slate — used when the Application
      // List's "Clear Sample Data" resets the live applicant, since that used
      // to only clear RegistrationContext (who the applicant is) while
      // leaving all of their old review progress behind in AdminContext,
      // making every step look like it still had leftover filled-in data
      // from a previous test run instead of resetting to empty. Keeps
      // `adminUser` (stay logged in) and `negativeList` (a real historical
      // record, not per-applicant scratch state) untouched.
      resetReview: () => setState((prev) => ({ ...prev, review: createInitialReview() })),
      logout: () => {
        window.localStorage.removeItem(STORAGE_KEY);
        setState(initialState);
      },
    }),
    [state, hydrated]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);

  if (!context) {
    throw new Error('useAdmin must be used within AdminProvider');
  }

  return context;
}
