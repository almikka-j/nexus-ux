'use client';

import { useRef, useState, useLayoutEffect } from 'react';

import Box from '@mui/material/Box';
import Menu from '@mui/material/Menu';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

// One line of outlined action buttons (G43, 2026-11-19). The ones that don't fit
// move into a "⋯" menu at the end — measured, so a wider screen shows more.
// Used by the Application Details card when a page adds its reports
// (Credit Approval: View full application + each step report + officer notes).

export type AdminOverflowAction = { label: string; icon: string; onClick: () => void };

const GAP = 10;
const MORE_WIDTH = 40;

const buttonSx = {
  color: '#1C2A6E',
  borderColor: '#C7CEEA',
  borderRadius: '10px',
  px: 2,
  whiteSpace: 'nowrap',
  flexShrink: 0,
  fontSize: 13,
  '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' },
} as const;

export function AdminOverflowActions({ actions }: { actions: AdminOverflowAction[] }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(actions.length);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return undefined;
    const fit = () => {
      const widths = Array.from(measure.children).map((child) => (child as HTMLElement).offsetWidth);
      const available = row.clientWidth;
      const total = widths.reduce((sum, width) => sum + width, 0) + GAP * Math.max(widths.length - 1, 0);
      if (total <= available) {
        setVisible(widths.length);
        return;
      }
      // Leave room for the ⋯ button; always keep the first action.
      let used = MORE_WIDTH;
      let count = 0;
      for (const width of widths) {
        if (used + width + GAP > available && count > 0) break;
        used += width + GAP;
        count += 1;
      }
      setVisible(count);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    // The buttons grow once their icons and font load — measure again then.
    observer.observe(measure);
    return () => observer.disconnect();
  }, [actions]);

  const shown = actions.slice(0, visible);
  const hidden = actions.slice(visible);

  return (
    <Box ref={rowRef} sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: `${GAP}px`, width: 1, minWidth: 0 }}>
      {/* Off-screen copy, only to measure each button's width. */}
      <Box
        ref={measureRef}
        aria-hidden
        sx={{ position: 'absolute', visibility: 'hidden', pointerEvents: 'none', display: 'flex', gap: `${GAP}px`, top: 0, left: 0 }}
      >
        {actions.map((action) => (
          <Button key={action.label} variant="outlined" tabIndex={-1} startIcon={<Iconify icon={action.icon} width={18} />} sx={buttonSx}>
            {action.label}
          </Button>
        ))}
      </Box>
      {shown.map((action) => (
        <Button key={action.label} variant="outlined" startIcon={<Iconify icon={action.icon} width={18} />} onClick={action.onClick} sx={buttonSx}>
          {action.label}
        </Button>
      ))}
      {hidden.length > 0 && (
        <>
          <IconButton
            aria-label="More actions"
            onClick={(event) => setAnchor(event.currentTarget)}
            sx={{ width: MORE_WIDTH, height: MORE_WIDTH, flexShrink: 0, color: '#1C2A6E', border: '1px solid #C7CEEA', borderRadius: '10px', '&:hover': { borderColor: '#1C2A6E', bgcolor: 'rgba(28,42,110,0.04)' } }}
          >
            <Iconify icon="solar:menu-dots-bold-duotone" width={20} />
          </IconButton>
          <Menu
            anchorEl={anchor}
            open={!!anchor}
            onClose={() => setAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{ paper: { sx: { mt: 0.75, minWidth: 250, borderRadius: '10px' } } }}
          >
            {hidden.map((action) => (
              <MenuItem
                key={action.label}
                onClick={() => {
                  setAnchor(null);
                  action.onClick();
                }}
                sx={{ gap: 1.25, fontSize: 13.5 }}
              >
                <Iconify icon={action.icon} width={18} sx={{ color: '#1C2A6E' }} />
                {action.label}
              </MenuItem>
            ))}
          </Menu>
        </>
      )}
    </Box>
  );
}
