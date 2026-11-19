'use client';

import { useEffect, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

// The sticky "Sections" side nav of long process pages (G25): jump links
// to the page's sections, the one in view highlighted. Same look as the
// Call Report / Credit Scoring / Requirement Checklist copies.

/** `flag` puts a red dot on a section that still has something missing;
 * `done` a green check on one that is complete (the dot wins if both). */
export type AdminSectionNavItem = { id: string; label: string; flag?: boolean; done?: boolean };

export function AdminSectionNav({
  items,
  title = 'Sections',
  value,
  onSelect,
}: {
  items: readonly AdminSectionNavItem[];
  /** The small heading above the list. */
  title?: string;
  /** Picker mode: the selected item, and what a click selects — instead of
   * scrolling to sections (e.g. Email Templates shows one card at a time). */
  value?: string;
  onSelect?: (id: string) => void;
}) {
  const [scrollActiveId, setActiveId] = useState<string>(items[0]?.id ?? '');
  const activeId = onSelect ? value : scrollActiveId;

  useEffect(() => {
    if (onSelect) return undefined;
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((section): section is HTMLElement => !!section);
    if (!sections.length) return undefined;

    // The section in view = the last one whose top has passed the header line
    // (the first until any has); at the page's bottom, the last section — so a
    // short last section still lights up. (Was an IntersectionObserver that only
    // saw the sections that had just changed, and could keep an earlier one lit.)
    const update = () => {
      const line = 120;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = sections.filter((section) => section.getBoundingClientRect().top <= line);
      const current = atBottom ? sections[sections.length - 1] : (passed[passed.length - 1] ?? sections[0]);
      setActiveId(current.id);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [items, onSelect]);

  const jumpTo = (id: string) => {
    if (onSelect) {
      onSelect(id);
      return;
    }
    setActiveId(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Box
      sx={{
        borderRadius: '16px',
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
          {title}
        </Typography>
      </Box>
      <Stack sx={{ px: 1, pb: 1 }} spacing={0.25}>
        {items.map((item) => {
          const active = activeId === item.id;
          return (
            <ButtonBase
              key={item.id}
              onClick={() => jumpTo(item.id)}
              sx={{
                position: 'relative',
                textAlign: 'left',
                justifyContent: 'space-between',
                gap: 1,
                pl: 1.75,
                pr: 1.25,
                py: 0.85,
                borderRadius: '10px',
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
              {/* A long name wraps to a second line instead of being cut off with "…". */}
              <Typography
                sx={{
                  lineHeight: 1.35,
                  fontSize: 13,
                  fontWeight: active ? 700 : 600,
                  color: active ? '#1C2A6E' : '#14172A',
                }}
              >
                {item.label}
              </Typography>
              {item.flag ? (
                <Box component="span" aria-label="missing" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#F04438', flexShrink: 0 }} />
              ) : (
                item.done && (
                  <Iconify icon="solar:check-circle-bold-duotone" width={18} aria-label="complete" sx={{ color: '#12B76A', flexShrink: 0 }} />
                )
              )}
            </ButtonBase>
          );
        })}
      </Stack>
    </Box>
  );
}
