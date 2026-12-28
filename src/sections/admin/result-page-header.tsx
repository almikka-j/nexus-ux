'use client';

import type { ReactNode } from 'react';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { getLoanNumber } from 'src/utils/get-loan-number';
import { formatAdminDate } from 'src/components/admin-ui';

// ----------------------------------------------------------------------

/**
 * Shared header for the dedicated result pages (Call Report result, Initial
 * Credit Checking result, Full Application, Appraisal Report result) — every
 * one of them is only ever reached via window.open(..., '_blank') into a
 * brand-new tab (see ApplicationDetailsCard's and AssignedAppraiserCard's
 * action buttons), never same-tab navigation. A new tab has no prior
 * history of its own, so router.back() either does nothing or — if the
 * tab was navigated around inside afterward — walks that tab's own
 * history instead of returning to where the tab came from. "Back" closes
 * the tab instead, falling back to browser history only on the rare
 * chance window.close() is blocked (e.g. a tab not opened by script).
 */
export function ResultPageHeader({
  title,
  meta,
  action,
  applicant,
  backHref,
  hideBack = false,
  stamp,
  compact = false,
}: {
  title: string;
  /** Another applicant than the live one (e.g. a sample application). */
  applicant?: { name: string; email: string };
  /** Back goes here (same-tab pages) instead of closing the tab. */
  backHref?: string;
  /** The page shows Back itself (e.g. above a multi-column layout). */
  hideBack?: boolean;
  /** Replaces "Generated {now}" — e.g. a record page's "Updated {last change}"; at: null hides it.
   * `text` shows as is, no date (e.g. "Preview only" for a report not generated yet). */
  stamp?: { label: string; at: string | null } | { text: string };
  /** One row: logo · title · stamp — the page shows the applicant itself (Application Profile). */
  compact?: boolean;
  /** Optional extra detail shown after App No. in the banner (e.g. the officer). The generated date/time is shown by the header itself. */
  meta?: string;
  /** Optional trailing control (e.g. a PDF export button), right-aligned in the banner's title row. */
  action?: ReactNode;
}) {
  const router = useRouter();
  const { signUpData } = useRegistration();
  // Set after mount so the server and client renders agree.
  const [generatedAt, setGeneratedAt] = useState('');
  // Inside the Presentation's presenter (a frame): no Back (nowhere to go back to) and no export.
  const [embedded, setEmbedded] = useState(false);
  useEffect(() => {
    setEmbedded(window.self !== window.top);
  }, []);
  const stampText = stamp && 'text' in stamp ? stamp.text : undefined;
  const stampLabel = stamp && 'label' in stamp ? stamp.label : 'Generated';
  const stampAt = stamp && 'at' in stamp ? stamp.at : undefined;
  useEffect(() => {
    if (stampText) {
      setGeneratedAt(stampText);
      return;
    }
    const at = stamp ? stampAt : new Date().toISOString();
    if (!at) {
      setGeneratedAt('');
      return;
    }
    const date = new Date(at);
    setGeneratedAt(
      `${stampLabel} ${formatAdminDate(date, { time: true })}`
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stampLabel, stampAt, stampText]);

  if (!signUpData && !applicant) return null;

  const fullName = applicant
    ? applicant.name
    : `${signUpData!.prefix ? `${signUpData!.prefix} ` : ''}${signUpData!.firstName}${signUpData!.middleName ? ` ${signUpData!.middleName}` : ''} ${signUpData!.lastName}${signUpData!.extensionName ? ` ${signUpData!.extensionName}` : ''}`;
  const email = applicant ? applicant.email : signUpData!.email;

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
      return;
    }
    window.close();
    // If the tab is still open after close() (browsers refuse to close a
    // tab the page itself didn't open), fall back to browser history.
    router.back();
  };

  return (
    <Stack spacing={1.25}>
      {!hideBack && !embedded && (
      <Button
        onClick={handleBack}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={16} />}
        sx={{
          alignSelf: 'flex-start',
          fontSize: 13,
          fontWeight: 600,
          color: '#5A6273',
          px: 0,
          minHeight: 'auto',
          py: 0.25,
          '&:hover': { color: '#1C2A6E', bgcolor: 'transparent' },
        }}
      >
        Back
      </Button>
      )}

      <Box
        sx={{
          borderRadius: '16px 16px 0 0',
          bgcolor: '#1C2A6E',
          px: { xs: 2, sm: 3 },
          py: { xs: 1.75, sm: 2 },
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
          spacing={{ xs: 0.75, sm: 2 }}
        >
          {/* The PG Finance logo (white, for the navy banner) + when this report was generated. */}
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
            <Box component="img" src="/logo/logo-full-white.png" alt="PG Finance" sx={{ display: 'block', height: 22, width: 'auto' }} />
            {compact && (
              <>
                <Box sx={{ width: '1px', height: 16, bgcolor: 'rgba(255,255,255,0.3)' }} />
                <Typography sx={{ fontSize: 16, fontWeight: 800, color: 'common.white', whiteSpace: 'nowrap' }}>{title}</Typography>
              </>
            )}
            {generatedAt && (
              <>
                <Box sx={{ width: '1px', height: 16, bgcolor: 'rgba(255,255,255,0.3)' }} />
                <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', whiteSpace: 'nowrap' }}>
                  {generatedAt}
                </Typography>
              </>
            )}
          </Stack>
          {/* No export inside the presenter (a frame), 2026-11-26. */}
          {action && !embedded && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Stack>

        {!compact && (
        <Box sx={{ mt: 1.25 }}>
          <Typography sx={{ fontSize: { xs: 19, sm: 22 }, fontWeight: 800, color: 'common.white', lineHeight: 1.2 }}>
            {title}
          </Typography>
          <Stack
            direction="row"
            flexWrap="wrap"
            alignItems="center"
            sx={{ rowGap: 0.25, columnGap: 1, mt: 0.5 }}
          >
            <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: 'common.white' }}>{fullName}</Typography>
            <Box sx={{ width: 3, height: 3, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.4)' }} />
            <Typography sx={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)' }}>
              App No. <Box component="span" sx={{ fontWeight: 700, color: 'common.white' }}>{getLoanNumber(email)}</Box>
            </Typography>
            {meta && (
              <>
                <Box sx={{ width: 3, height: 3, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.4)' }} />
                <Typography sx={{ fontSize: 12.5, color: 'rgba(255,255,255,0.75)' }}>{meta}</Typography>
              </>
            )}
          </Stack>
        </Box>
        )}
      </Box>
    </Stack>
  );
}
