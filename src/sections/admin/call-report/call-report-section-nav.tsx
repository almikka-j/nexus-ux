'use client';

import { useEffect, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

const SECTION_ITEMS = [
  { id: 'call-report-interaction', label: 'Interaction Record' },
  { id: 'call-report-validation', label: 'Application Validation' },
  { id: 'call-report-aml-kyc', label: 'AML / KYC' },
  { id: 'call-report-understanding', label: 'Customer Understanding' },
  { id: 'call-report-loan-package', label: 'Proposed Loan Package' },
  { id: 'call-report-risk-disposition', label: 'Risk & Disposition' },
  { id: 'call-report-system-validation', label: 'AI Validation' },
  { id: 'call-report-endorsement', label: 'Endorsement' },
  { id: 'call-report-preview-submit', label: 'Preview & Submit' },
] as const;

export function CallReportSectionNav() {
  const [activeId, setActiveId] = useState<string>(SECTION_ITEMS[0].id);

  useEffect(() => {
    const sections = SECTION_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (section): section is HTMLElement => !!section
    );
    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-96px 0px -70% 0px', threshold: 0 }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const jumpTo = (id: string) => {
    setActiveId(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Box
      sx={{
        borderRadius: '14px',
        bgcolor: 'common.white',
        border: '1px solid #EBEDF3',
        boxShadow: '0 1px 2px rgba(20,23,42,0.04)',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ px: 2, pt: 1.75, pb: 1 }}>
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            color: '#8891A6',
          }}
        >
          Sections
        </Typography>
      </Box>
      <Stack sx={{ px: 1, pb: 1 }} spacing={0.25}>
        {SECTION_ITEMS.map((item) => {
          const active = activeId === item.id;
          return (
            <ButtonBase
              key={item.id}
              onClick={() => jumpTo(item.id)}
              sx={{
                position: 'relative',
                justifyContent: 'flex-start',
                textAlign: 'left',
                pl: 1.75,
                pr: 1.25,
                py: 0.85,
                borderRadius: '9px',
                bgcolor: active ? '#F5F7FF' : 'transparent',
                '&:hover': { bgcolor: active ? '#F5F7FF' : '#FAFBFD' },
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  left: 0,
                  top: 6,
                  bottom: 6,
                  width: 3,
                  borderRadius: 999,
                  bgcolor: active ? '#1C2A6E' : 'transparent',
                },
              }}
            >
              <Typography
                noWrap
                sx={{
                  fontSize: 13,
                  fontWeight: active ? 700 : 600,
                  color: active ? '#1C2A6E' : '#14172A',
                }}
              >
                {item.label}
              </Typography>
            </ButtonBase>
          );
        })}
      </Stack>
    </Box>
  );
}
