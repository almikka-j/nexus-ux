'use client';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

// ----------------------------------------------------------------------
// Underlined page tabs (G34) — switch between the parts of one record (e.g.
// the Application Profile's Application Info / Collateral / Business …).
// Scrolls horizontally when they don't fit. `flags` puts a red dot on the
// tabs that still have something missing.
// ----------------------------------------------------------------------

export function AdminTabs<T extends string>({
  value,
  tabs,
  onChange,
  flags = [],
}: {
  value: T;
  tabs: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  flags?: readonly T[];
}) {
  return (
    <Tabs
      value={value}
      onChange={(_, next: T) => onChange(next)}
      variant="scrollable"
      scrollButtons="auto"
      sx={{
        minHeight: 44,
        borderBottom: '1px solid #EEF0F5',
        '& .MuiTabs-indicator': { bgcolor: '#1C2A6E', height: 2.5 },
        '& .MuiTab-root': {
          minHeight: 44,
          px: 1.75,
          fontSize: 13,
          fontWeight: 600,
          textTransform: 'none',
          color: '#5A6273',
          '&.Mui-selected': { color: '#1C2A6E', fontWeight: 700 },
        },
      }}
    >
      {tabs.map((tab) => (
        <Tab
          key={tab.value}
          value={tab.value}
          label={tab.label}
          iconPosition="end"
          icon={
            flags.includes(tab.value) ? (
              <span style={{ width: 6, height: 6, borderRadius: 999, background: '#F04438', display: 'inline-block' }} />
            ) : undefined
          }
          sx={{ gap: 0.75 }}
        />
      ))}
    </Tabs>
  );
}
