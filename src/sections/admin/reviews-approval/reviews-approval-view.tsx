'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import {
  StatusBadge,
  adminCardSx,
  adminPageSx,
  formatAdminDate,
  AdminSectionNav,
  AdminCardHeading,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { PresentationVotes } from '../presentation/presentation-sections';
import { presentationDecisionLabel } from '../presentation/presentation-options';

// Reviews and Approval (Application → Reviews and Approval, after the Presentation) —
// docs/218-reviews-and-approval.md. The Presentation's "Proceed to Reviews and Approval" lands
// here. For now it shows what the Presentation decided — the decision, the votes and the Legal
// Notes — read-only; this step's own actions are pending from the business.

const SECTIONS = [
  { id: 'reviews-approval-decision', label: 'Presentation Decision' },
  { id: 'reviews-approval-votes', label: 'Votes' },
  { id: 'reviews-approval-legal-notes', label: 'Legal Notes' },
];

const DECISION_TONE = { proceed: 'success', 'proceed-crecom': 'info', 'proceed-execom': 'info', declined: 'error' } as const;
const hasText = (html: string) => html.replace(/<[^>]*>/g, '').trim().length > 0;

export function ReviewsApprovalView() {
  const { signUpData } = useRegistration();
  const { review } = useAdmin();
  const presentation = review.presentation;

  if (!signUpData) return null;

  const last = presentation.escalations[presentation.escalations.length - 1];

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <ApplicationReviewHeader step="Reviews and Approval" reviewStep="reviewsApproval" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <ApplicationDetailsCard collapsible officerNotesProcess="Reviews and Approval" />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={SECTIONS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <Box id="reviews-approval-decision" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
              <AdminCardHeading title="Presentation Decision" subtitle="What the presenter decided at the end of the Presentation." />
              {presentation.decision ? (
                <Stack spacing={1}>
                  <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
                    <StatusBadge tone={DECISION_TONE[presentation.decision]} label={presentationDecisionLabel(presentation.decision)} />
                    {presentation.decidedAt && (
                      <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>
                        {formatAdminDate(presentation.decidedAt, { time: true })}
                        {presentation.decidedBy ? ` · ${presentation.decidedBy}` : ''}
                      </Typography>
                    )}
                  </Stack>
                  {(presentation.decision === 'proceed-crecom' || presentation.decision === 'proceed-execom') && last && (
                    <Typography sx={{ fontSize: 13, color: '#5A6273' }}>Selected to attend: {last.attendees.join(', ')}</Typography>
                  )}
                  {presentation.decision === 'declined' && presentation.remarks && (
                    <Typography sx={{ fontSize: 13, color: '#5A6273' }}>{presentation.remarks}</Typography>
                  )}
                </Stack>
              ) : (
                <Typography sx={{ fontSize: 13, color: '#8891A6', fontStyle: 'italic' }}>The Presentation has no decision yet.</Typography>
              )}
            </Box>

            <Box id="reviews-approval-votes" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
              <AdminCardHeading title="Votes" subtitle="How each attendee voted on the Presentation." />
              <Stack spacing={1.5}>
                <PresentationVotes draft={presentation} committee={review.creditApproval.approvalAuthority} />
              </Stack>
            </Box>

            <Box id="reviews-approval-legal-notes" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
              <AdminCardHeading title="Legal Notes" subtitle="Written by the presenter for the legal team." />
              {hasText(presentation.legalNotes) ? (
                <Box
                  sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, '& p': { m: 0 }, '& ul, & ol': { my: 0.5, pl: 2.5 }, '& ul': { listStyleType: 'disc' }, '& ol': { listStyleType: 'decimal' } }}
                  dangerouslySetInnerHTML={{ __html: presentation.legalNotes }}
                />
              ) : (
                <Typography sx={{ fontSize: 13, color: '#8891A6', fontStyle: 'italic' }}>No legal notes yet.</Typography>
              )}
            </Box>
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
