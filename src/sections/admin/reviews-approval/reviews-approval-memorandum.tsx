'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import ListItemText from '@mui/material/ListItemText';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/routes/components';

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
  adminTypographySx,
  outlinedNavyButtonSx,
  AdminLabeledField,
  TONE_COLORS,
  formatSignOffDate,
  AdminReportSignOff,
  AdminNumberedSectionHeader,
  primaryNavyButtonSx,
} from 'src/components/admin-ui';

import { PresentationVotes } from '../presentation/presentation-sections';
import { memoReady, memorandumStatus, MEMO_TO_SHORT, memoToList, memoToValue, MEMO_TO_OPTIONS, MEMORANDUM_STATUS_COPY } from './reviews-approval-state';

import type { Committee } from '../presentation/presentation-types';
import type { MemorandumFields, ApprovalMemorandum } from './reviews-approval-types';

// The Memorandum Approval (docs/218-reviews-and-approval.md, 2026-12-10) — PGFC's memo (the
// business's screenshot: content only, the look is the design system's). The client Deferred (the
// requested amendment) → the officer writes the memo here (a form: three fields per row, the three
// sections as rich text under labels, auto-saved) → **Endorse** → everyone who voted on the Presentation votes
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
export function MemorandumContent({
  memo,
  committees,
  showVotes = true,
}: {
  memo: ApprovalMemorandum;
  committees: Committee[];
  /** The committees' votes (section V) — shown on the approval pages (default). */
  showVotes?: boolean;
}) {
  return (
    <Stack spacing={3}>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="I" title="Memorandum" />
        <FieldTable>
          <FieldTableRow pairs={[['Memo To', memo.memoTo || '—'], ['Date', formatMemoDate(memo.date) || '—']]} />
          {/* No Memo From (2026-12-10) — the officer shows in the sign-off as Prepared by. */}
          <FieldTableRow pairs={[['Subject', memo.subject || '—']]} />
        </FieldTable>
      </Stack>
      {SECTIONS.map((section, index) => (
        <Stack key={section.key} spacing={1.25}>
          <AdminNumberedSectionHeader index={ROMAN[index]} title={section.label} />
          <Rich html={memo[section.key]} />
        </Stack>
      ))}
      {showVotes && (
        <Stack spacing={1.25}>
          <AdminNumberedSectionHeader index="V" title="Committee Recommendation" />
          <PresentationVotes draft={memo} committees={committees} />
        </Stack>
      )}
      <AdminReportSignOff
        entries={[
          { label: 'Prepared by', name: memo.preparedBy || '—', meta: `Account Officer · ${formatSignOffDate(memo.submittedAt)}` },
          { label: 'Endorsed by', name: memo.endorsedBy || '—', meta: formatSignOffDate(memo.submittedAt), pending: !memo.endorsedBy },
        ]}
      />
    </Stack>
  );
}

/** Memorandum Approval (2026-12-10): while Draft the form is right on the card (no modal) — Endorse
 * at the bottom right. Once endorsed the card shows the status only — one bordered row like the
 * Assigned Appraiser card (subject + status badge, memo to, where it stands; Open Memorandum
 * Approval once there is a result, View Memo + endorsed date) — View Memo opens the memo in a modal. */
export function MemorandumCard({
  memo,
  committees,
  onChange,
  onEndorse,
  resultHref,
}: {
  memo: ApprovalMemorandum;
  committees: Committee[];
  onChange: (fields: Partial<MemorandumFields>) => void;
  onEndorse: () => void;
  /** The admin's page (Memorandum Approval nav), where the result is decided (2026-12-10). */
  resultHref?: string;
}) {
  const [viewing, setViewing] = useState(false);
  const status = memorandumStatus(memo);
  const copy = MEMORANDUM_STATUS_COPY[status];
  const editing = status === 'draft';
  // A stored free-text Memo To (before the select) stays as an option.
  const toOptions = [...MEMO_TO_OPTIONS, ...memoToList(memo.memoTo).filter((pick) => !MEMO_TO_OPTIONS.includes(pick))];

  return (
    <Box id="reviews-approval-memorandum" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading
        title="Memorandum Approval"
        subtitle={
          editing
            ? 'The client deferred — write the memo on the requested amendment, then Endorse it: the committees vote on it in Report Approvals and the result is in Memorandum Approval.'
            : status === 'for-approval'
              ? 'Endorsed — the committees vote in Report Approvals. The result shows here once the vote is in.'
              : 'The committees have voted — the result is decided in Memorandum Approval.'
        }
        action={editing ? <StatusBadge tone={copy.tone} label={copy.label} /> : undefined}
      />
      {editing ? (
        <Stack spacing={3}>
          {/* A form like the others (2026-12-10 — not the report layout). Only what the officer
              decides: Memo To (a dropdown) and the Subject on one row, then Background, Request and
              Recommendation / Justification. Memo From, Date, Prepared by and Endorsed by are not
              typed — Endorse stamps them (the officer, the day). Auto-saved. */}
          <Box sx={{ display: 'grid', gap: 2, pt: 1, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' } }}>
            {/* A multiple select like the Credit Approval's (chips, a checkbox per option). */}
            <TextField
              select
              fullWidth
              size="small"
              label="Memo To *"
              value={memoToList(memo.memoTo)}
              onChange={(event) => {
                const next = event.target.value as unknown as string[] | string;
                const picked = typeof next === 'string' ? next.split(',') : next;
                // Keep the options' order, whatever order they were picked in.
                onChange({ memoTo: memoToValue(toOptions.filter((option) => picked.includes(option))) });
              }}
              InputLabelProps={{ shrink: true }}
              SelectProps={{
                multiple: true,
                displayEmpty: true,
                renderValue: (selected) => {
                  const picks = selected as string[];
                  return picks.length === 0 ? (
                    <Typography component="span" sx={{ fontSize: 13, color: '#8891A6' }}>
                      Select committees
                    </Typography>
                  ) : (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {picks.map((pick) => (
                        <Chip
                          key={pick}
                          size="small"
                          label={MEMO_TO_SHORT[pick] ?? pick}
                          sx={{ fontSize: 11.5, fontWeight: 600, height: 22, bgcolor: TONE_COLORS.info.bg, color: TONE_COLORS.info.text }}
                        />
                      ))}
                    </Box>
                  );
                },
              }}
              sx={{ ...adminFieldSx, '& .MuiSelect-select': { whiteSpace: 'normal' } }}
            >
              {toOptions.map((option) => (
                <MenuItem
                  key={option}
                  value={option}
                  sx={{ fontSize: 13, py: 0.25, '&.Mui-selected, &.Mui-selected.Mui-focusVisible': { bgcolor: 'transparent' }, '&.Mui-selected:hover': { bgcolor: 'action.hover' } }}
                >
                  <Checkbox size="small" checked={memoToList(memo.memoTo).includes(option)} />
                  <ListItemText primary={option} primaryTypographyProps={{ fontSize: 13 }} />
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              size="small"
              label="Subject *"
              placeholder="What the memo is about"
              value={memo.subject}
              onChange={(event) => onChange({ subject: event.target.value })}
              InputLabelProps={{ shrink: true }}
              sx={{ ...adminFieldSx, gridColumn: { md: 'span 2' } }}
            />
          </Box>
          {SECTIONS.map((section) => (
            <AdminLabeledField key={section.key} label={section.key === 'request' ? `${section.label} *` : section.label}>
              <RichTextField value={memo[section.key]} placeholder={section.placeholder} onChange={(html) => onChange({ [section.key]: html })} />
            </AdminLabeledField>
          ))}
          {/* The form's submit at the bottom, right — like the other forms. */}
          <Stack direction="row" justifyContent="flex-end">
            <Tooltip title={!memoReady(memo) ? 'Fill in Memo To, the Subject and the Request first' : ''}>
              <span>
                <Button
                  variant="contained"
                  disabled={!memoReady(memo)}
                  onClick={onEndorse}
                  startIcon={<Iconify icon="solar:send-square-bold-duotone" width={18} />}
                  sx={{ ...primaryNavyButtonSx, px: 2.5 }}
                >
                  Endorse
                </Button>
              </span>
            </Tooltip>
          </Stack>
        </Stack>
      ) : (
        <>
          {/* Endorsed: the status only — one bordered row like the Assigned Appraiser card's
              (assigned-appraiser-card.tsx); View Memo opens the memo in a modal. No votes here —
              they are in Report Approvals (2026-12-10). */}
          <Box sx={{ borderRadius: '10px', border: '1px solid #EEF0F5', overflow: 'hidden' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1} sx={{ p: 1.5 }}>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.25 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{memo.subject || 'Memorandum'}</Typography>
                  <StatusBadge tone={copy.tone} label={copy.label} />
                </Stack>
                <Typography sx={{ fontSize: 12, color: '#5A6273' }}>{memo.memoTo ? `To ${memo.memoTo}` : 'Memorandum on the requested amendment'}</Typography>
                <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>
                  {status === 'for-approval' ? 'Waiting for the result from Report Approvals' : `Result: ${copy.label} — decided in Memorandum Approval`}
                </Typography>
              </Box>
              <Stack alignItems={{ xs: 'flex-start', sm: 'flex-end' }} spacing={0.5} sx={{ flexShrink: 0 }}>
                <Stack direction="row" spacing={0.75}>
                  {/* The result is decided on the admin's page (Memorandum Approval nav), not here. */}
                  {status !== 'for-approval' && resultHref && (
                    <Button
                      component={RouterLink}
                      href={resultHref}
                      variant="contained"
                      size="small"
                      startIcon={<Iconify icon="solar:clipboard-check-bold-duotone" width={16} />}
                      sx={{ ...primaryNavyButtonSx, px: 1.5 }}
                    >
                      Open Memorandum Approval
                    </Button>
                  )}
                  <Button variant="outlined" size="small" onClick={() => setViewing(true)} startIcon={<Iconify icon="solar:document-text-bold-duotone" width={16} />} sx={{ ...outlinedNavyButtonSx, px: 1.5 }}>
                    View Memo
                  </Button>
                </Stack>
                {memo.submittedAt && <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>Endorsed on {formatAdminDate(memo.submittedAt, { time: true })}</Typography>}
              </Stack>
            </Stack>
          </Box>
          <MemorandumViewDialog open={viewing} memo={memo} committees={committees} onClose={() => setViewing(false)} />
        </>
      )}
    </Box>
  );
}

/** The endorsed memo in a modal (read-only report; sticky header, docs/225 G17) — without the votes
 * (they are in Report Approvals, 2026-12-10). */
function MemorandumViewDialog({ open, memo, committees, onClose }: { open: boolean; memo: ApprovalMemorandum; committees: Committee[]; onClose: () => void }) {
  const copy = MEMORANDUM_STATUS_COPY[memorandumStatus(memo)];
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" scroll="paper" PaperProps={{ sx: { borderRadius: '16px' } }}>
      <DialogTitle sx={{ position: 'sticky', top: 0, zIndex: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography sx={adminTypographySx.cardTitle}>Memorandum Approval</Typography>
              <StatusBadge tone={copy.tone} label={copy.label} />
            </Stack>
            <Typography sx={adminTypographySx.denseSubtitle}>The memo as endorsed.</Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close Memorandum Approval">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: { xs: 2, md: 3 } }}>
        <Box sx={{ pt: 1 }}>
          <MemorandumContent memo={memo} committees={committees} showVotes={false} />
        </Box>
      </DialogContent>
    </Dialog>
  );
}
