'use client';

import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';

import { useRegistration } from 'src/auth/registration-context';
import { adminPageSx, ADMIN_CARD_STACK_SPACING } from 'src/components/admin-ui';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';

// Legal page (docs/220-legal.md) — the shell; its sections come in the next task.

export function LegalView() {
  const { signUpData } = useRegistration();
  if (!signUpData) return null;
  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <ApplicationReviewHeader step="Legal" reviewStep="legal" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <ApplicationDetailsCard collapsible officerNotesProcess="Legal" />
      </Stack>
    </Container>
  );
}
