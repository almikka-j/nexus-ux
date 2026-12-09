'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field';
import {
  FieldTable,
  StatusBadge,
  adminCardSx,
  adminFieldSx,
  FieldTableRow,
  AdminCardHeading,
  formatSignOffDate,
  AdminReportSignOff,
  AdminNumberedSectionHeader,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
} from 'src/components/admin-ui';

import { PresentationVotes } from '../presentation/presentation-sections';
import { memoReady, memorandumStatus, MEMORANDUM_STATUS_COPY } from './reviews-approval-state';

import type { Committee } from '../presentation/presentation-types';
import type { MemorandumFields, ApprovalMemorandum } from './reviews-approval-types';

// The Memorandum Approval (docs/218-reviews-and-approval.md, 2026-12-10) — PGFC's memo (the
// business's screenshot: content only, the look is the design system's). The client Deferred (the
// requested amendment) → the officer writes the memo here (three fields per row, the three
// sections as rich text, auto-saved) → **Endorse** → everyone who voted on the Presentation votes
// on it in Request → Report Approvals → Memorandum Approval. Once endorsed the memo reads as a report
// (numbered pill headers, FieldTable, the vote, the sign-off — 2026-12-10); no PDF export.

const SECTIONS: { key: 'background' | 'request' | 'recommendation'; label: string; placeholder: string }[] = [
  { key: 'background', label: 'Background', placeholder: 'The approved loan and what the client said when the Approval Letter was read to them' },
  { key: 'request', label: 'Request', placeholder: 'What the client asks to amend — e.g. a higher amount against additional collateral' },
  { key: 'recommendation', label: 'Recommendation / Justification', placeholder: 'Your recommendation to the committees and why' },
];

const grid = { display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' } };
const hasText = (html: string) => html.replace(/<[^>]*>/g, '').trim().length > 0;
const richSx = { fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, '& p': { m: 0 }, '& ul, & ol': { my: 0.5, pl: 2.5 }, '& ul': { listStyleType: 'disc' }, '& ol': { listStyleType: 'decimal' } };

const ROMAN = ['II', 'III', 'IV'];

const formatMemoDate = (value: string) => {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

function Rich({ html }: { html: string }) {
  return hasText(html) ? (
    // The officer's own rich text (RichTextField), shown like the Presentation report's minutes.
    // eslint-disable-next-line react/no-danger
    <Box sx={richSx} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <Typography sx={{ fontSize: 13, color: '#8891A6', fontStyle: 'italic' }}>None.</Typography>
  );
}

/** The memo read-only, in the report-page layout (2026-12-10 — numbered pill headers, FieldTable,
 * the sign-off; docs/225 G21 / G27): I. Memorandum · II. Background · III. Request ·
 * IV. Recommendation / Justification · V. Committee Recommendation (the vote) · Sign-off. Reviews
 * and Approval once endorsed, and the approver's page. */
export function MemorandumContent({ memo, committees }: { memo: ApprovalMemorandum; committees: Committee[] }) {
  return (
    <Stack spacing={3}>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="I" title="Memorandum" />
        <FieldTable>
          <FieldTableRow pairs={[['Memo To', memo.memoTo || '—'], ['Date', formatMemoDate(memo.date) || '—']]} />
          <FieldTableRow pairs={[['Memo From', memo.memoFrom || '—'], ['Subject', memo.subject || '—']]} />
        </FieldTable>
      </Stack>
      {SECTIONS.map((section, index) => (
        <Stack key={section.key} spacing={1.25}>
          <AdminNumberedSectionHeader index={ROMAN[index]} title={section.label} />
          <Rich html={memo[section.key]} />
        </Stack>
      ))}
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="V" title="Committee Recommendation" />
        <PresentationVotes draft={memo} committees={committees} />
      </Stack>
      <AdminReportSignOff
        entries={[
          { label: 'Prepared by', name: memo.preparedBy || '—', meta: `Account Officer · ${formatSignOffDate(memo.submittedAt)}` },
          { label: 'Endorsed by', name: memo.endorsedBy || '—', meta: formatSignOffDate(memo.submittedAt), pending: !memo.endorsedBy },
        ]}
      />
    </Stack>
  );
}

export function MemorandumCard({
  memo,
  committees,
  onChange,
  onEndorse,
}: {
  memo: ApprovalMemorandum;
  committees: Committee[];
  onChange: (fields: Partial<MemorandumFields>) => void;
  onEndorse: () => void;
}) {
  const status = memorandumStatus(memo);
  const copy = MEMORANDUM_STATUS_COPY[status];
  const editing = status === 'draft';
  const field = (key: 'memoTo' | 'memoFrom' | 'date' | 'subject' | 'preparedBy' | 'endorsedBy', label: string, placeholder?: string) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      type={key === 'date' ? 'date' : 'text'}
      placeholder={placeholder}
      value={memo[key]}
      onChange={(event) => onChange({ [key]: event.target.value })}
      InputLabelProps={{ shrink: true }}
      sx={adminFieldSx}
    />
  );

  return (
    <Box id="reviews-approval-memorandum" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading
        title="Memorandum Approval"
        subtitle={
          editing
            ? 'The client deferred — write the memo on the requested amendment, then Endorse it: everyone who voted on the Presentation votes on it in Report Approvals.'
            : status === 'for-approval'
              ? 'Endorsed — the committees vote in Report Approvals. Approved when everyone has voted and most approve.'
              : 'The committees have voted.'
        }
        // The status only — no PDF export (2026-12-10).
        action={<StatusBadge tone={copy.tone} label={copy.label} />}
      />
      {editing ? (
        <Stack spacing={3}>
          {/* The same numbered sections as the endorsed memo (the report layout); three per row, no
              empty slot (two rows of three). */}
          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader index="I" title="Memorandum" />
          <Box sx={grid}>
            {field('memoTo', 'Memo To', 'e.g. Credit Committee')}
            {field('memoFrom', 'Memo From')}
            {field('date', 'Date')}
            {field('subject', 'Subject', 'Required')}
            {field('preparedBy', 'Prepared by')}
            {field('endorsedBy', 'Endorsed by')}
          </Box>
          </Stack>
          {SECTIONS.map((section, index) => (
            <Stack key={section.key} spacing={1.25}>
              <AdminNumberedSectionHeader index={ROMAN[index]} title={section.key === 'request' ? `${section.label} (required)` : section.label} />
              <RichTextField value={memo[section.key]} placeholder={section.placeholder} onChange={(html) => onChange({ [section.key]: html })} />
            </Stack>
          ))}
          {/* The form's submit at the bottom, right — like the other forms. */}
          <Stack direction="row" justifyContent="flex-end">
            <Button
              variant="contained"
              disabled={!memoReady(memo)}
              onClick={onEndorse}
              startIcon={<Iconify icon="solar:send-square-bold-duotone" width={18} />}
              sx={{ ...primaryNavyButtonSx, px: 2.5 }}
            >
              Endorse
            </Button>
          </Stack>
        </Stack>
      ) : (
        <MemorandumContent memo={memo} committees={committees} />
      )}
    </Box>
  );
}
