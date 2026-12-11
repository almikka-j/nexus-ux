# Reviews and Approval (Application → Reviews and Approval)

> **Maintenance rule:** update this file whenever `src/sections/admin/reviews-approval/*` or the
> Reviews and Approval step wiring change (last: 2026-12-10 — "Approved – Not Availed" (the client does not avail the approved loan; was "Approved Account Not Availed"); the Approval Letter is no longer signed;
> the Memorandum Approval card shows the status only; Memorandum Approval is its own nav item, out of Report Approvals; Legal View edits the letter; the letter closes with the President's signature; the button reads just Accepted; the memo form is Memo To (dropdown) + Subject + the three sections, the rest stamped on Endorse; Clear Deferred top right; the approved memo → Proceed to Requirement Checklist / Credit Approval, no Collateral Amendments; votes in Report Approvals, the admin's result and decision on the Memorandum Approval nav page). Companion to `docs/215-presentation.md` (the step before
> — its Decision leads here) and `docs/220-legal.md` (the step after).

## What it is

A step **between the Presentation and Legal** — reached by the Presentation's **Approve** (its Result, 2026-12-10; docs/215): `ReviewStep` `'reviewsApproval'`, route
`/admin/applications/[id]/reviews-and-approval` (`paths.admin.reviewsApproval(id)`), nav
**Reviews and Approval** under Presentation, its own listing `applicationsByStep('reviewsApproval')`.

**The flow (2026-12-10, the business's Application Process chart; revised the same day):** the
officer **views / downloads the Approval Letter and reads it to the client** on the call, then records
the **Client's Decision** — the page's Decision card:

```
Accepted ─► Legal (no signed letter; the button reads just "Accepted" — 2026-12-10)
Declined ─► the Negative List — the application ends
Deferred (no modal) ─► the Memorandum Approval opens at once: written here → Endorse →
   the Presentation's voters vote (nav → Memorandum Approval)
     (the officer waits here: "Waiting for the result from Report Approvals" + View Memo; no votes shown)
     Approved    ─► Proceed to Requirement Checklist  or  Proceed to Credit Approval (the loop:
                    the Credit Approval returned → a fresh Presentation → back here)
     Disapproved ─► Retain Credit Approval (back to the client on the first letter)
                    or Approved – Not Availed (ends; thank-you email)
```

The chart's "Request acceptable?" step (Acceptable / Not Acceptable) was left out at the business's
request: Deferred goes straight to the memo. The 2026-12-04 **Revise Credit Approval** button (Application Details card) and **Amendment Rejected**
were removed — the loop goes through an approved memo now; Amendment Rejected became Approved –
Not Availed. The client email for this step is the **Loan approval** template (docs/245).

## The page (`reviews-approval-view.tsx`)

`ApplicationReviewHeader` → `ApplicationDetailsCard` — with **Credit approval report** and
**Presentation report** as report buttons (they open in a new tab, like the other step reports; the
Presentation report is `paths.admin.presentationResult(id)` →
`/admin/applications/[id]/presentation/result`, `presentation-result-view.tsx`: I. Decision,
II. Votes, III. Minutes & Directives, IV. Legal Notes, in the report-page layout) — then the Sections
nav beside three cards (2026-12-03):

**The cards (2026-12-10)** — in the flow's order; the Sections nav lists only the cards shown:

1. **Approval Letter** (`reviews-approval-letter.tsx` → `ApprovalLetterCard`) — unchanged from
   2026-12-04: PGFC's own letter (template `approval-letter` in `legal-templates.ts`),
   **auto-populated** by `useApprovalLetterFields()` (`approval-letter.ts`; pure builder in
   `approval-letter-fields.ts`): Date, Account Name / Address, Facility, Amount (Final Recommended),
   Term, Security per TCT (Appraisal Reports, else the Offered Collateral), Terms and Conditions (the
   Credit Approval's legal documents), the fixed rows and CONFORME. One row: **View** (modal) and
   **Download** (PDF) — no DOCX, no Generate. **No signing (2026-12-10):** For Document Signing,
   Upload Signed and View Signed were removed (with the row's Status / Updated columns and the
   context's `sendApprovalLetterForSigning` / `uploadSignedApprovalLetter`); View / Download always
   give the letter as it stands now, and Proceed to Legal no longer waits for a signed copy.
   **Closing (2026-12-10):** "Sincerely yours," with the President's signature (a **sample** image,
   `public/assets/signatures/president-signature-sample.svg` — Rico M. De La Cruz, President) on the
   left, **Conforme:** with the account name and "Owner" on the right, then the italic
   electronically-generated disclaimer (`LETTER_CLOSING` in `legal-templates.ts`).
   **Legal View (2026-12-10):** floating settings → **Switch to Legal View** (always listed; the page
   opens in the Admin View; while in it the item reads **Switch to Admin View** to go back). Legal only **edits and saves** there: the page shows just the Approval
   Letter (no Client's Decision, memo, Collateral or memo Decision). The row gets an **Edit** button
   (like Legal's document modal) → **Edit Loan Approval Letter**: **Account Name / Business Name** and
   **Address / Business Address** on one row, **Terms and Conditions** on its own
   (`LETTER_EDITABLE_FIELDS`); Cancel / **Save** (only changed fields are stored); **Use Auto-filled**
   once edited. The row then reads "Edited by Legal"; View / Download show the edits. Stored in
   `approvalLetter.fields` (`setReviewsApprovalLetterFields`; `null` resets; blocked once settled) and
   applied by `useApprovalLetterFields()`, so the **Memorandum Approval** page's letter shows them too.
   **No Legal View on the Memorandum Approval page** (2026-12-10) — Legal edits only on Reviews and Approval.
2. **Client's Decision** (`ClientDecisionCard`, `reviews-approval-decision.tsx`) — **the page's
   Decision**, the standard decision card (G10): **Accepted** (green; just "Accepted" since 2026-12-10 — Legal and Loan Availment follow in parallel, so no "Proceed to Legal" label; status "Accepted"; no signed
   letter needed since 2026-12-10 — records Accepted, decides `proceed-legal`, opens Legal), **Declined** (outlined;
   a reason, warns that it cannot be undone; settles the step as `declined` and the page adds the
   client to the **Negative List**), **Deferred** (more; **no modal** — the Memorandum Approval
   opens below at once and its Request holds the amendment). Once Deferred a notice points to the
   memo and **Clear Deferred** is
   offered until the memo is endorsed. **Always ongoing (simulation, 2026-12-10):** after Endorse
   to Appraisal the new round can be played at once — nothing waits for the Presentation. The "Round N — sent back"
   notice was removed (2026-12-10).
3. **Memorandum Approval** (`reviews-approval-memorandum.tsx` → `MemorandumCard`) — shown once the
   client **Deferred**. PGFC's memo (content from the business's
   screenshot, look from the design system): **Memo To · Memo From · Date** / **Subject · Prepared by ·
   Endorsed by** (three per row), then **Background**, **Request** (required) and
   **Recommendation / Justification** (`RichTextField`, auto-saved). **While Draft the form is on the card
   (no modal, 2026-12-10)** — the status badge in the heading, **Endorse** at the bottom right (needs
   Subject and Request). **Once endorsed the card shows the status only** — one bordered row like
   the Assigned Appraiser card's: the subject + the status badge (For Approval → Approved /
   Disapproved), "To <Memo To>", "x of y approved" (`memoCount`); **View Memo** with "Endorsed on
   <date>" under it opens `MemorandumViewDialog` (sticky header, G17) with `MemorandumContent`. **No Download** (removed 2026-12-10). While the memo is a draft, the floating
   **Fill with Sample Data** fills it. Endorse copies
   **every Presentation attendee, by committee**, as the memo's voters (votes cleared). Once endorsed
   the memo reads as a **report** (`MemorandumContent`, 2026-12-10 — the report-page layout, docs/225
   G21 / G27): **I. Memorandum** (FieldTable: Memo To · Date / Memo From · Subject), **II. Background**,
   **III. Request**, **IV. Recommendation / Justification**, **V. Committee Recommendation** (the
   Presentation's `PresentationVotes` table, now taking any `{ attendees }`) and the **Sign-off**
   (`AdminReportSignOff`: Prepared by / Endorsed by). The form uses the same numbered headers for
   I–IV. **Outcome rule:** once everyone has voted, **Approved** when more than half
   approved, else **Disapproved** (`memorandumStatus`).
4. ~~Collateral Amendments~~ — **removed from the page (2026-12-10)**: the approved memo goes to the
   Requirement Checklist (new collateral is added there, as in the normal flow) or the Credit
   Approval. The component (`reviews-approval-collateral.tsx`) stays for the design system's
   `AdminTableEditRow` example; collateral endorsed in older rounds is already in the Offered Collateral.
5. **Decision** — the memo's outcome (`MemorandumDecisionCard`) — **on the Memorandum Approval nav's page (admin mode), not on Reviews and Approval** (2026-12-10), shown once the vote is in. Until
   then the memo card reads "Waiting for the result from Report Approvals" (View Memo). **No votes on
   Reviews and Approval** (2026-12-10): the memo card, View Memo (`showVotes={false}`) and the
   outcome notices show no counts — the votes are only on the approval page (Report Approvals):
   - **Approved** (2026-12-10) — **Proceed to Requirement Checklist** (navy) or **Proceed to Credit
     Approval** (outlined) — `proceedMemorandumTo(target)`, like the Presentation's Defer: the Credit
     Approval goes back as **Returned**, the Presentation starts over and this step starts a new round
     (`restartForRevision(…, target)` keeps the round and its memo in `revisions`, kind
     `requirement-checklist` / `credit-approval`); opens that step. Coming back, the page is ongoing at
     once (no lock — a simulation). Replaces Collateral Amendments → Endorse to Appraisal
     (`endorseCollateralToAppraisal` removed);
   - **Disapproved** — **Retain Credit Approval** (the client's decision and the memo cleared, the
     memo kept in `retentions`; the letter unchanged) or **Approved – Not Availed** (outlined, a
     reason; ends — toast "thank-you email sent").

**Memorandum Approval** — its own nav item right under Reviews and Approval (2026-12-10; moved out of
Report Approvals). The list `/admin/memorandum-approvals` (`paths.admin.memorandumApprovals`,
`memorandum-approvals-view.tsx`): the live application's memo always listed — Applicant, Subject (To …),
Endorsed By, Endorsed On, Votes ("Approved n/m"), Status (Not ready until endorsed). The row opens
`/admin/memorandum-approvals/[id]` (`paths.admin.memorandumApprovalDetail(id)`, `memorandum-approval-detail-view.tsx`;
back link "Back to Memorandum Approval"); the old `/admin/report-approvals/memorandum` redirects to the list. **Two pages (2026-12-10, latest):** one view, `MemorandumApprovalDetailView({ mode })`.
- **Report Approvals → Memorandum Approval** (`paths.admin.reportApprovalsDetail('memorandum')`,
  `mode="vote"`): the committees **vote** (Your Vote); back to Report Approvals. The row: subject ·
  Approved n/m, Endorsed On, status (Not ready until endorsed).
- **Memorandum Approval nav → `/admin/memorandum-approvals/[id]`** (`mode="admin"`): the nav item stays active on it (`isAdminNavChildActive`); the **admin's
  result — no voting**. While the vote is out: "Waiting for the vote". Then `MemorandumDecisionCard`:
  **Disapproved** → Retain Credit Approval (back to Reviews and Approval) / Approved Account Not
  Availed; **Approved** → Proceed to Requirement Checklist / Proceed to Credit Approval. The page
  never starts a sample memo on its own (only the voting page does). Its **floating settings**: **Ongoing
  Vote** (only the first voter has voted), **Approved**, **Declined** (`simulateMemorandumOutcome` —
  the memo endorsed with the sample, an ended step reopened; CRECOM's members vote when the
  Presentation has no roster). The **first card** (both pages): Approved Loan Amount (the letter's
  amount when the Credit Approval has none), Memo To (SMT / CRECOM / EXECOM), Endorsed (date · by),
  Votes (n of m voted, then approved).
- **Reviews and Approval**: the memo card is the form while a draft; **Endorse opens the memo's
  page** (`/admin/memorandum-approvals/[id]`, 2026-12-10); once endorsed, its **status
  row** (subject + badge, "Waiting for the result from Report Approvals" / "Result: … — decided in
  Memorandum Approval"; **Open Memorandum Approval** once there is a result (`resultHref`), **View
  Memo** — the memo without votes). No votes on Reviews and Approval. The Client's Decision's
  Deferred notice then reads "the memo is endorsed; its vote and result are in Memorandum Approval"
  with **Open Memorandum Approval** (`memoHref`). The page: the approval header (only what the memo does not show — Approved Loan
Amount, Committee), the memo as a report in one card with no extra heading (no Download; the vote is its section V) ; the **reports the approver weighs it against** sit in the **first card** (the approval header's
new `actions`, docs/225 G14 — a divider and `AdminOverflowActions`, like the Application Details
card): **Approval Letter** (its View modal,
`ApprovalLetterViewDialog`), **Credit approval report**, **Presentation report**, **Appraisal
report**, **Financial evaluation report** (each in a new tab), and **Your Vote** — the Presentation's card: Approve /
Decline / Defer (the shared `YourVoteCard`, 2026-12-10: optional Remarks on the card; once voted, Change Vote — docs/215), as the fixed simulated approver (`PRESENTATION_APPROVER`),
changeable until everyone has voted. **Sample data (floating settings, 2026-12-10):** with no memo
endorsed yet, **opening the page** (after the stored state loads) marks the client Deferred —
reopening an ended step — fills the memo (blank fields only) and endorses it
(`fillMemorandumApprovalSample`), so there is always something to vote on (a simulation).
While the memo is out — here and on Reviews and Approval — **Fill with Sample Data** fills the vote
as **Disapproved** (all decline but the first) and **Fill with Sample Votes** as **Approved** (all
approve but the last).

**Applications list:** the Reviews and Approval row reads **Approved – Not Availed** or **Declined by
Client** once the step ends that way.

The client is told of the approval by phone, outside the system (the **Inform Borrower** card was
removed, 2026-12-03); the follow-up email is the Loan approval template (docs/245).

## State (`review.reviewsApproval`, `ReviewsApprovalDraft`)

`decision` ('' | proceed-legal | not-availed | declined — a stored `amendment-rejected` hydrates to
not-availed), `remarks`, `decidedAt` / `decidedBy`; **`clientResponse`** ('' | accepted | deferred |
declined), `clientRemarks`, `clientRespondedAt` / `clientRespondedBy`; **`memorandum`**
(`ApprovalMemorandum`: memoTo, memoFrom, date, subject, background / request / recommendation HTML,
preparedBy, endorsedBy, submittedAt / submittedBy, `attendees` by committee); `collateralAmendments`
(status pending "To Endorse" / agreed "Endorsed" / rejected — old drafts only); `approvalLetter`
(stays `requested` — no signing since 2026-12-10; older drafts may hold `for-signing` / `signed`, now ignored); **`revisions`** (each round sent back: reason, when,
by, `kind`, the memo); **`retentions`** (each Retain Credit Approval, with its memo); `sampleData`.

Helpers (`reviews-approval-state.ts`): `reviewsApprovalStage`, `memorandumStatus`, `memoCount`,
`memoVoters`, `memoAttendeesFrom`, `memoReady`, `memorandumOpen`, `restartForRevision`,
`retainCreditApproval`, `canProceedToLegal`, `canRespond`, `isSettled`. Actions:
`respondReviewsApprovalClient`, `setReviewsApprovalMemorandum`,
`endorseReviewsApprovalMemorandum`, `voteReviewsApprovalMemorandum`, `fillMemorandumSampleVotes`,
`retainReviewsApprovalCreditApproval`, `endorseCollateralToAppraisal`, `decideReviewsApproval`
('proceed-legal' | 'not-availed'), the collateral and letter actions, `fillReviewsApprovalSample` /
`clearReviewsApprovalSample` (rounds and retentions kept).

**Memorandum form (2026-12-10, revised):** a form like the others, not the report layout (no numbered
pill headers): **Memo To \*** (multiple select, chips + checkboxes like the Credit Approval's — `MEMO_TO_OPTIONS`: SMT, CRECOM, EXECOM; stored joined with ", ", `memoToList` / `memoToValue`) and **Subject \***
on one row, then **Background**, **Request \*** and **Recommendation / Justification** as rich text
under a label above (`AdminLabeledField`). **Memo From, Date, Prepared by and Endorsed by are not
typed**, and the memo report no longer shows Memo From (the officer is Prepared by in the sign-off) — Endorse stamps them (`memoEndorsementStamp`: the officer and the day). `memoReady` needs
Memo To, the Subject and the Request. **Clear Deferred** sits at the Client's Decision card's top
right (`AdminDecisionCard`'s new `headerAction`, docs/225 G10), not among the decisions.

**Fill with Sample Data** (2026-12-10, revised): always offered; it **fills whatever form is open
where the step stands and never starts the step over** (`fillReviewsApprovalSampleInPlace`) — the
memo's form while it is a draft, the vote (Disapproved) while it is out — no sample collateral
since 2026-12-10; with sample
data on, a blank letter field reads a sample value. **Remove Sample Data** is a separate item once a
sample is on (resets the step, rounds kept). **Fill with Sample Votes** while the memo is out.

## Pending from the business (not built)

- Whether the Approval Letter's contact line (in PGFC's template, a named person and mobile) should instead be the assigned account officer.
- The real CRECOM / EXECOM member lists (`COMMITTEE_MEMBERS` holds prototype names).
- The memo's outcome rule (built: everyone voted, more than half approved) and whether every
  Presentation attendee votes or only some committees.
- The client-side email link to Accept / Decline / Amend (the chart's note) — for now the officer
  records the client's decision; the thank-you email on Not Availed is only a toast.
- An "Approved not Availed" list of its own (for now a status on the Applications list).
