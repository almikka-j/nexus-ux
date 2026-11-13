import type { ApplicationData } from 'src/auth/registration-context';
import type { PaymentDetails, CollateralPhoto, ApplicationReview } from 'src/auth/admin-context';

import { APPRAISAL_DOC_META, CREDIT_INVESTIGATION_DOC_META, FINANCIAL_EVALUATION_DOC_META } from '../requirement-checklist-docs';

// ----------------------------------------------------------------------
// Every file uploaded for an application across the steps — the
// Application Profile's Documents (docs/250-application-profile.md). Pure:
// it only reads what each step already stored. The shapes differ per step
// (data URLs in `fileData`, blob: links in `fileUrl` / `attachmentFileUrl`,
// some keep only a file name), so each is mapped to one row shape here.
// `href` is null when the step kept only the name (nothing to open), and a
// `blob:` href only works in the session that uploaded it.
// ----------------------------------------------------------------------

export type StepDocument = {
  id: string;
  /** The step / page it was uploaded in, e.g. "Requirement Checklist". */
  step: string;
  /** What it is, e.g. "Valid ID — front" or the checklist document's name. */
  label: string;
  /** A group inside the step — e.g. "Main documents" or "Collateral CR-2024-55213". */
  group?: string;
  fileName: string;
  href: string | null;
  uploadedAt: string | null;
  uploadedBy?: string | null;
  remarks?: string;
};

const DOC_LABEL: Record<string, string> = Object.fromEntries(
  [...CREDIT_INVESTIGATION_DOC_META, ...FINANCIAL_EVALUATION_DOC_META, ...APPRAISAL_DOC_META].map((meta) => [meta.key, meta.label])
);
/** Document names the app already uses (Credit Investigation, Financial Evaluation, Appraisal checklists) — the Add Document name suggestions. */
export const DOCUMENT_NAME_SUGGESTIONS: string[] = Object.values(DOC_LABEL)
  .filter((label, index, labels) => labels.indexOf(label) === index)
  .sort((a, b) => a.localeCompare(b));
const docLabel = (key: string) => DOC_LABEL[key] ?? key.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

// A data URL / URL from the onboarding (a File object can't be opened later).
const asHref = (value: unknown): string | null => (typeof value === 'string' && value ? value : null);
const fileNameOf = (href: string | null, fallback: string) =>
  href && !href.startsWith('data:') && !href.startsWith('blob:') ? (href.split('/').pop() ?? fallback) : fallback;

export function collectStepDocuments(application: ApplicationData, review: ApplicationReview): StepDocument[] {
  const rows: StepDocument[] = [];
  // A placeholder time (the epoch, used by seeded sample files) means "not known".
  const known = (at: string | null | undefined) => (at && new Date(at).getFullYear() > 2000 ? at : null);
  const add = (row: Omit<StepDocument, 'id'> & { id?: string }) =>
    rows.push({ ...row, uploadedAt: known(row.uploadedAt), id: row.id ?? `${row.step}:${row.label}:${rows.length}` });

  // Borrower onboarding / preliminary application
  const personal = application.personalInfo;
  const idFront = asHref(personal?.idFile);
  if (idFront) add({ step: 'Borrower Application', label: 'Valid ID — front', fileName: 'valid-id-front', href: idFront, uploadedAt: application.submittedAt ?? null });
  const idBack = asHref(personal?.idFileBack);
  if (idBack) add({ step: 'Borrower Application', label: 'Valid ID — back', fileName: 'valid-id-back', href: idBack, uploadedAt: application.submittedAt ?? null });
  const selfie = asHref(application.selfiePhoto);
  if (selfie) add({ step: 'Borrower Application', label: 'Selfie with ID', fileName: 'selfie-with-id', href: selfie, uploadedAt: application.submittedAt ?? null });
  const business = asHref(application.financialInfo?.businessDocument);
  if (business) add({ step: 'Borrower Application', label: 'Business document', fileName: fileNameOf(business, 'business-document'), href: business, uploadedAt: application.submittedAt ?? null });

  // Initial Credit Checking — justification, bureau reports, reconsideration proofs
  const justification = review.creditChecking?.justificationDocument;
  if (justification) add({ step: 'Initial Credit Checking', label: 'Justification document', fileName: justification.fileName, href: justification.fileData, uploadedAt: null, remarks: review.creditChecking.justificationText || undefined });
  const bureaus: [string, { id: string; fileName: string; fileData: string; uploadedAt: string }[] | undefined][] = [
    ['CIBI report', review.cibiForm?.reportFiles],
    ['LOANDEX report', review.loandexFiles],
    ['CIC report', review.cicFiles],
    ['CMAP report', review.cmapFiles],
    ['NFIS-BAP report', review.nfisBapFiles],
    ['PGFC Exposure report', review.pgfcExposureFiles],
  ];
  bureaus.forEach(([label, files]) =>
    (files ?? []).forEach((file) => add({ id: file.id, step: 'Initial Credit Checking', label, fileName: file.fileName, href: file.fileData, uploadedAt: file.uploadedAt }))
  );
  (review.decisionHistory ?? []).forEach((entry) =>
    entry.files.forEach((file) => add({ step: entry.step || 'Reconsideration', label: 'Decision proof', fileName: file.fileName, href: file.fileData, uploadedAt: entry.at, uploadedBy: entry.by, remarks: entry.remarks || undefined }))
  );

  // Requirement Checklist — documents, and each collateral's documents
  (review.requirementChecklist?.documents ?? []).forEach((doc) => {
    if (doc.fileName) add({ step: 'Requirement Checklist', group: 'Main documents', label: docLabel(doc.key), fileName: doc.fileName, href: doc.fileUrl, uploadedAt: doc.uploadedAt, uploadedBy: doc.uploadedBy, remarks: doc.remarks || undefined });
  });
  (review.requirementChecklist?.appraisalGroups ?? []).forEach((group) =>
    group.documents.forEach((doc) => {
      if (doc.fileName)
        add({ step: 'Requirement Checklist', group: `Collateral ${group.tctNumber || group.id}`, label: docLabel(doc.key), fileName: doc.fileName, href: doc.fileUrl, uploadedAt: doc.uploadedAt, uploadedBy: doc.uploadedBy, remarks: doc.remarks || undefined });
    })
  );

  // Credit Investigation — checklist, the report's additional documents, transcript, fee proof
  const ci = review.creditInvestigation;
  (ci?.documents ?? []).forEach((doc) => {
    if (doc.fileName) add({ step: 'Credit Investigation', label: doc.label || docLabel(doc.key), fileName: doc.fileName, href: doc.fileUrl, uploadedAt: doc.uploadedAt, uploadedBy: doc.uploadedBy, remarks: doc.remarks || undefined });
  });
  [...(ci?.report?.consumerDocuments ?? []), ...(ci?.report?.commercialDocuments ?? [])].forEach((doc) =>
    add({ id: doc.id, step: 'Credit Investigation', label: doc.label || 'Additional document', fileName: doc.fileName, href: doc.fileUrl, uploadedAt: doc.uploadedAt })
  );
  if (ci?.report?.transcriptFileName) add({ step: 'Credit Investigation', label: 'CI transcript', fileName: ci.report.transcriptFileName, href: null, uploadedAt: ci.report.transcriptUploadedAt ?? null });
  const payment = (step: string, label: string, details: PaymentDetails | undefined) => {
    if (details?.attachmentFileName) add({ step, label, fileName: details.attachmentFileName, href: details.attachmentFileUrl, uploadedAt: details.paidAt, remarks: details.remarks || undefined });
  };
  payment('Credit Investigation', 'CI fee — proof of payment', ci?.ciFeePayment);

  // Appraisal — fee proof, the appraiser's report file, photos and attachments, per report
  (review.appraisal?.reportBundles ?? []).forEach((bundle, index) => {
    const tag = (review.appraisal.reportBundles.length ?? 0) > 1 ? ` — report ${index + 1}` : '';
    payment('Appraisal', `Appraisal fee — proof of payment${tag}`, bundle.feePayment);
    const realEstate = bundle.realEstateReport;
    if (realEstate?.fileName) add({ step: 'Appraisal', label: `Appraisal report${tag}`, fileName: realEstate.fileName, href: realEstate.fileUrl, uploadedAt: realEstate.uploadedAt });
    const photo = (label: string, item: CollateralPhoto | null | undefined) => {
      if (item?.fileName) add({ step: 'Appraisal', label: `${item.label || label}${tag}`, fileName: item.fileName, href: item.fileUrl, uploadedAt: item.uploadedAt });
    };
    photo('Front photo', realEstate?.attachmentFrontPhoto);
    photo('Left side photo', realEstate?.attachmentLeftSidePhoto);
    photo('Right side photo', realEstate?.attachmentRightSidePhoto);
    photo('Rear photo', realEstate?.attachmentRearPhoto);
    (realEstate?.feeAttachments ?? []).forEach((item) => photo('Attachment', item));
    (realEstate?.landTitles ?? []).forEach((title) => (title.lotPlotPhotos ?? []).forEach((item) => photo('Lot plot image', item)));
    (bundle.chattelReport?.fileAttachments ?? []).forEach((item) => photo('Chattel attachment', item));
    (bundle.machineriesReport?.fileAttachments ?? []).forEach((item) => photo('Machineries attachment', item));
  });

  // Financial Evaluation — bank statements (name only) and additional files
  (review.bankStatements ?? []).forEach((statement) => {
    if (statement.statementFileName) add({ step: 'Financial Evaluation', label: 'Bank statement', fileName: statement.statementFileName, href: null, uploadedAt: statement.statementUploadedAt });
  });
  (review.additionalFinancialFiles ?? []).forEach((file) =>
    add({ id: file.id, step: 'Financial Evaluation', label: 'Additional financial file', fileName: file.fileName, href: file.fileData, uploadedAt: file.uploadedAt, remarks: file.remarks || undefined })
  );

  return rows;
}
