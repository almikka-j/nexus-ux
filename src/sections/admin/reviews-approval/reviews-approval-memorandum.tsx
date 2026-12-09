'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field';
import {
  FieldTable,
  StatusBadge,
  adminCardSx,
  adminFieldSx,
  FieldTableRow,
  formatAdminDate,
  AdminCardHeading,
  formatSignOffDate,
  adminTypographySx,
  AdminReportSignOff,
  AdminNumberedSectionHeader,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
} from 'src/components/admin-ui';

import { PresentationVotes } from '../presentation/presentation-sections';
import { memoCount, memoReady, memorandumStatus, MEMORANDUM_STATUS_COPY } from './reviews-approval-state';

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

/** The card shows the memo's status only (2026-12-10) — one bordered row like the Assigned
 * Appraiser card (subject + status badge, memo to, votes; button + endorsed date) — no table; the form (Draft) or the endorsed memo opens in a
 * modal. */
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
  const [open, setOpen] = useState(false);
  const status = memorandumStatus(memo);
  const copy = MEMORANDUM_STATUS_COPY[status];
  const editing = status === 'draft';
  const count = memoCount(memo);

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
      />
      {/* Status only (2026-12-10): one bordered row like the Assigned Appraiser card's
          (assigned-appraiser-card.tsx) — the memo on the left, the status and the button on the
          right; the button opens the memo's modal. No table. */}
      <Box sx={{ borderRadius: '10px', border: '1px solid #EEF0F5', overflow: 'hidden' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1} sx={{ p: 1.5 }}>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.25 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: memo.subject ? '#14172A' : '#8891A6' }}>{memo.subject || 'No subject yet'}</Typography>
              <StatusBadge tone={copy.tone} label={copy.label} />
            </Stack>
            <Typography sx={{ fontSize: 12, color: '#5A6273' }}>{memo.memoTo ? `To ${memo.memoTo}` : 'Memorandum on the requested amendment'}</Typography>
            {!editing && (
              <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>
                {count.approved} of {count.total} approved
              </Typography>
            )}
          </Box>
          <Stack alignItems={{ xs: 'flex-start', sm: 'flex-end' }} spacing={0.5} sx={{ flexShrink: 0 }}>
            {editing ? (
              <Button variant="contained" size="small" onClick={() => setOpen(true)} startIcon={<Iconify icon="solar:pen-2-bold-duotone" width={16} />} sx={{ ...primaryNavyButtonSx, px: 1.5 }}>
                Write Memo
              </Button>
            ) : (
              <Button variant="outlined" size="small" onClick={() => setOpen(true)} startIcon={<Iconify icon="solar:document-text-bold-duotone" width={16} />} sx={{ ...outlinedNavyButtonSx, px: 1.5 }}>
                View Memo
              </Button>
            )}
            {memo.submittedAt && <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>Endorsed on {formatAdminDate(memo.submittedAt, { time: true })}</Typography>}
          </Stack>
        </Stack>
      </Box>
      <MemorandumDialog
        open={open}
        memo={memo}
        committees={committees}
        onChange={onChange}
        onEndorse={() => {
          onEndorse();
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </Box>
  );
}

/** The memo's modal — the form while Draft (auto-saved; Endorse at the bottom), the report once
 * endorsed. Sticky header like the other forms (docs/225 G17). */
function MemorandumDialog({
  open,
  memo,
  committees,
  onChange,
  onEndorse,
  onClose,
}: {
  open: boolean;
  memo: ApprovalMemorandum;
  committees: Committee[];
  onChange: (fields: Partial<MemorandumFields>) => void;
  onEndorse: () => void;
  onClose: () => void;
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
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" scroll="paper" PaperProps={{ sx: { borderRadius: '16px' } }}>
      <DialogTitle sx={{ position: 'sticky', top: 0, zIndex: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography sx={adminTypographySx.cardTitle}>Memorandum Approval</Typography>
              <StatusBadge tone={copy.tone} label={copy.label} />
            </Stack>
            <Typography sx={adminTypographySx.denseSubtitle}>
              {editing ? 'Saved as you type. Endorse sends it to the committees for their vote.' : 'The memo as endorsed, with the committees’ vote.'}
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close Memorandum Approval">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: { xs: 2, md: 3 } }}>
        {editing ? (
          <Stack spacing={3} sx={{ pt: 1 }}>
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
          </Stack>
        ) : (
          <Box sx={{ pt: 1 }}>
            <MemorandumContent memo={memo} committees={committees} />
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2.5, bgcolor: 'common.white', borderTop: '1px solid #EEF0F5' }}>
        <Button onClick={onClose} sx={{ color: '#5A6273', fontWeight: 700 }}>
          Close
        </Button>
        {editing && (
          <Tooltip title={!memoReady(memo) ? 'Fill in the Subject and the Request first' : ''}>
            <span>
              <Button
                variant="contained"
                disabled={!memoReady(memo)}
                onClick={onEndorse}
                startIcon={<Iconify icon="solar:send-square-bold-duotone" width={18} />}
                sx={{ ...primaryNavyButtonSx, px: 2.5, fontWeight: 700 }}
              >
                Endorse
              </Button>
            </span>
          </Tooltip>
        )}
      </DialogActions>
    </Dialog>
  );
}
