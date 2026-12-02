'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import {
  FieldTable,
  adminCardSx,
  adminPageSx,
  FieldTableRow,
  formatAdminDate,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { ResultPageHeader } from '../result-page-header';
import { PresentationVotes } from './presentation-sections';
import { approvedCount } from './presentation-state';
import { COMMITTEE_SHORT, presentationDecisionLabel } from './presentation-options';

// Presentation report page (/admin/applications/[id]/presentation/result, 2026-12-03) — opened in a
// new tab from a report button (Reviews and Approval's Application Details), like the other step
// reports: the decision, the votes, the minutes & directives and the Legal Notes, read-only, in the
// report-page layout (numbered pill headers, FieldTable).

const hasText = (html: string) => html.replace(/<[^>]*>/g, '').trim().length > 0;
const richSx = { fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, '& p': { m: 0 }, '& ul, & ol': { my: 0.5, pl: 2.5 }, '& ul': { listStyleType: 'disc' }, '& ol': { listStyleType: 'decimal' } };

function Rich({ html, empty }: { html: string; empty: string }) {
  return hasText(html) ? (
    <Box sx={richSx} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <Typography sx={{ fontSize: 13, color: '#8891A6', fontStyle: 'italic' }}>{empty}</Typography>
  );
}

export function PresentationResultView() {
  const { review } = useAdmin();
  const draft = review.presentation;
  const committees = review.creditApproval.approvalAuthority;
  const { approved, present } = approvedCount(draft);
  const decision = presentationDecisionLabel(draft.decision);
  const last = draft.escalations[draft.escalations.length - 1];
  const meta = decision ? `${decision}${draft.decidedAt ? ` · ${formatAdminDate(draft.decidedAt)}` : ''}` : 'No decision yet';

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ResultPageHeader title="Presentation Report" meta={meta} />
      <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}>
        <Stack spacing={3}>
          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader index="I" title="Decision" />
            <FieldTable>
              <FieldTableRow
                pairs={[
                  ['Committee', committees.length ? committees.map((key) => COMMITTEE_SHORT[key]).join(', ') : '—'],
                  ['Votes', `${approved} of ${present} approved`],
                ]}
              />
              <FieldTableRow
                pairs={[
                  ['Decision', decision || '—'],
                  ['Decided', draft.decidedAt ? `${formatAdminDate(draft.decidedAt, { time: true })}${draft.decidedBy ? ` · ${draft.decidedBy}` : ''}` : '—'],
                ]}
              />
              {(draft.decision === 'proceed-crecom' || draft.decision === 'proceed-execom') && last && (
                <FieldTableRow pairs={[['Selected to Attend', `${last.attendees.join(', ')} (${COMMITTEE_SHORT[last.committee]})`]]} />
              )}
              {draft.decision === 'declined' && <FieldTableRow pairs={[['Reason', draft.remarks || '—']]} />}
            </FieldTable>
          </Stack>

          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader index="II" title="Votes" />
            <PresentationVotes draft={draft} committees={committees} />
          </Stack>

          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader index="III" title="Minutes & Directives" />
            <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#5A6273' }}>Minutes</Typography>
            <Rich html={draft.minutes} empty="No minutes." />
            <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#5A6273', pt: 0.5 }}>Directives</Typography>
            <Rich html={draft.directives} empty="No directives." />
          </Stack>

          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader index="IV" title="Legal Notes" />
            <Rich html={draft.legalNotes} empty="No legal notes." />
          </Stack>
        </Stack>
      </Box>
    </Container>
  );
}
