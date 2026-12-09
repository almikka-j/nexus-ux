# Reviews and Approval (Application → Reviews and Approval)

> **Maintenance rule:** update this file whenever `src/sections/admin/reviews-approval/*` or the
> Reviews and Approval step wiring change (last: 2026-12-10 — the Memorandum Approval card shows the
> status only; the memo opens in a modal). Companion to `docs/215-presentation.md` (the step before
> — its Decision leads here) and `docs/220-legal.md` (the step after).

## What it is

A step **between the Presentation and Legal**: `ReviewStep` `'reviewsApproval'`, route
`/admin/applications/[id]/reviews-and-approval` (`paths.admin.reviewsApproval(id)`), nav
**Reviews and Approval** under Presentation, its own listing `applicationsByStep('reviewsApproval')`.

**The flow (2026-12-10, the business's Application Process chart; revised the same day):** the
officer **views / downloads the Approval Letter and reads it to the client** on the call, then records
the **Client's Decision** — the page's Decision card:

```
Accepted ─► Proceed to Legal (the signed letter needed)
Declined ─► the Negative List — the application ends
Deferred (no modal) ─► the Memorandum Approval opens at once: written here → Endorse →
   the Presentation's voters vote (Report Approvals → Memorandum Approval)
     Approved    ─► Collateral Amendments → Endorse to Appraisal (the loop: Appraisal → Credit
                    Approval revised → Report Approvals → a fresh Presentation → back here)
     Disapproved ─► Retain Credit Approval (back to the client on the first letter)
                    or Approved Account Not Availed (ends; thank-you email)
```

The chart's "Request acceptable?" step (Acceptable / Not Acceptable) was left out at the business's
request: Deferred goes straight to the memo. The 2026-12-04 **Revise Credit Approval** button (Application Details card) and **Amendment Rejected**
were removed — the loop goes through an approved memo now; Amendment Rejected became Approved
Account Not Availed. The client email for this step is the **Loan approval** template (docs/245).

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
   **Download** (PDF) — no DOCX, no Generate — then **For Document Signing** → **Upload Signed** →
   Signed (**View Signed**). The signed letter is still required for Proceed to Legal.
2. **Client's Decision** (`ClientDecisionCard`, `reviews-approval-decision.tsx`) — **the page's
   Decision**, the standard decision card (G10): **Accepted — Proceed to Legal** (green; needs the
   signed letter — records Accepted, decides `proceed-legal`, opens Legal), **Declined** (outlined;
   a reason, warns that it cannot be undone; settles the step as `declined` and the page adds the
   client to the **Negative List**), **Deferred** (more; **no modal** — the Memorandum Approval
   opens below at once and its Request holds the amendment). Once Deferred a notice points to the
   memo and **Clear Deferred** is
   offered until the memo is endorsed. **Always ongoing (simulation, 2026-12-10):** after Endorse
   to Appraisal the new round can be played at once — nothing waits for the Presentation; an info
   notice names the last round.
3. **Memorandum Approval** (`reviews-approval-memorandum.tsx` → `MemorandumCard`) — shown once the
   client **Deferred**. PGFC's memo (content from the business's
   screenshot, look from the design system): **Memo To · Memo From · Date** / **Subject · Prepared by ·
   Endorsed by** (three per row), then **Background**, **Request** (required) and
   **Recommendation / Justification** (`RichTextField`, auto-saved). **The card shows the status only
   (2026-12-10, no table):** one bordered row like the Assigned Appraiser card's — left: the
   subject + the status badge (Draft → For Approval → Approved / Disapproved), "To <Memo To>", and
   "x of y approved" once endorsed (`memoCount`); right: **Write Memo** (Draft) / **View Memo**
   (endorsed) with "Endorsed on <date>" under it. The button opens `MemorandumDialog` (sticky header with the badge, G17): the form while
   Draft, `MemorandumContent` once endorsed. **No Download** (removed 2026-12-10). **Endorse** sits
   at the bottom of the modal (`DialogActions`, needs Subject and Request) and closes it. While the memo is a draft, the floating
   **Fill with Sample Data** fills it. Endorse copies
   **every Presentation attendee, by committee**, as the memo's voters (votes cleared). Once endorsed
   the memo reads as a **report** (`MemorandumContent`, 2026-12-10 — the report-page layout, docs/225
   G21 / G27): **I. Memorandum** (FieldTable: Memo To · Date / Memo From · Subject), **II. Background**,
   **III. Request**, **IV. Recommendation / Justification**, **V. Committee Recommendation** (the
   Presentation's `PresentationVotes` table, now taking any `{ attendees }`) and the **Sign-off**
   (`AdminReportSignOff`: Prepared by / Endorsed by). The form uses the same numbered headers for
   I–IV. **Outcome rule:** once everyone has voted, **Approved** when more than half
   approved, else **Disapproved** (`memorandumStatus`).
4. **Collateral Amendments** (`reviews-approval-collateral.tsx`) — shown once the memo is
   **Approved** (and read only, `editable={false}`, when an earlier round left collateral). **Add
   Collateral** (Type, TCT / Ref. No., Market Value, Location in parts for Real Estate) → **To
   Endorse**; edit in place (`AdminTableEditRow`, G45) or remove while To Endorse; **Endorsed** after
   Endorse to Appraisal.
5. **Decision** — the memo's outcome (`MemorandumDecisionCard`), shown once the vote is in:
   - **Approved** — **Endorse to Appraisal** (needs collateral to endorse): the collateral joins the
     Offered Collateral and the Appraisal (a collateral row each in `appraisalGroups`;
     `appraisal.passed` back to null), the Credit Approval goes back as **Returned**, the
     Presentation starts over and this step starts a new round (`restartForRevision` keeps the round
     and its memo in `revisions`); opens the Appraisal. Coming back, the page is ongoing at once (no
     lock — a simulation);
   - **Disapproved** — **Retain Credit Approval** (the client's decision and the memo cleared, the
     memo kept in `retentions`; the letter unchanged) or **Approved Account Not Availed** (outlined, a
     reason; ends — toast "thank-you email sent").

**Report Approvals → Memorandum Approval** (`paths.admin.reportApprovalsDetail('memorandum')`,
`memorandum-approval-detail-view.tsx`): a row always listed (Not ready until endorsed; then the
subject · "Approved n/m" and the status). The page: the approval header (only what the memo does not show — Approved Loan
Amount, Committee), the memo as a report in one card with no extra heading (no Download; the vote is its section V) ; the **reports the approver weighs it against** sit in the **first card** (the approval header's
new `actions`, docs/225 G14 — a divider and `AdminOverflowActions`, like the Application Details
card): **Approval Letter** (its View modal,
`ApprovalLetterViewDialog`), **Credit approval report**, **Presentation report**, **Appraisal
report**, **Financial evaluation report** (each in a new tab), and **Your Vote** — the Presentation's card: Approve /
Decline / Defer (remarks for the last two), as the fixed simulated approver (`PRESENTATION_APPROVER`),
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
(`requested` Ready → `for-signing` → `signed`); **`revisions`** (each round sent back: reason, when,
by, `kind`, the memo); **`retentions`** (each Retain Credit Approval, with its memo); `sampleData`.

Helpers (`reviews-approval-state.ts`): `reviewsApprovalStage`, `memorandumStatus`, `memoCount`,
`memoVoters`, `memoAttendeesFrom`, `memoReady`, `memorandumOpen`, `restartForRevision`,
`retainCreditApproval`, `canProceedToLegal`, `canRespond`, `isSettled`. Actions:
`respondReviewsApprovalClient`, `setReviewsApprovalMemorandum`,
`endorseReviewsApprovalMemorandum`, `voteReviewsApprovalMemorandum`, `fillMemorandumSampleVotes`,
`retainReviewsApprovalCreditApproval`, `endorseCollateralToAppraisal`, `decideReviewsApproval`
('proceed-legal' | 'not-availed'), the collateral and letter actions, `fillReviewsApprovalSample` /
`clearReviewsApprovalSample` (rounds and retentions kept).

**Fill with Sample Data** (2026-12-10, revised): always offered; it **fills whatever form is open
where the step stands and never starts the step over** (`fillReviewsApprovalSampleInPlace`) — the
memo's form while it is a draft, five collateral To Endorse once the memo is approved; with sample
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
