'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Menu from '@mui/material/Menu';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ListItemText from '@mui/material/ListItemText';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field/rich-text-field';
import { FieldColumnTable, AdminTableEmptyState, AdminNumberedSectionHeader } from 'src/components/admin-ui';

import type { CreditApprovalDraft, CreditApprovalCollateral } from './credit-approval-types';

// Collateral Offered + Collateral Description (the staging app's Credit
// Approval parts, docs/175-credit-approval.md). The officer picks which of the
// application's collaterals are offered (Select Collateral) and describes them
// in rich text; the report reads both back.

const peso = (value: number) => `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Ref. No. with the type under it, Appraised Value, Location. */
function collateralRow(item: CreditApprovalCollateral) {
  return [
    <Box key={`${item.id}-ref`}>
      {item.refNo || '—'}
      <Typography sx={{ fontSize: 12.5, fontWeight: 500, color: '#8891A6' }}>{item.type || '—'}</Typography>
    </Box>,
    <Box key={`${item.id}-value`}>
      {item.appraisedValue == null ? 'Not yet appraised' : peso(item.appraisedValue)}
      {item.sharedReport && (
        <Typography sx={{ fontSize: 12.5, fontWeight: 500, color: '#8891A6' }}>Appraisal report total</Typography>
      )}
    </Box>,
    item.location || '—',
  ];
}

const COLUMNS = ['TCT / Ref. No. · Type', 'Appraised Value', 'Location'];
const TEMPLATE = 'minmax(180px, 1fr) minmax(160px, 0.8fr) minmax(0, 2fr)';

export function CollateralOfferedSection({
  id,
  collaterals,
  draft,
  editable,
  onChange,
}: {
  /** The jump id for the page's Sections nav (process page only). */
  id?: string;
  collaterals: CreditApprovalCollateral[];
  draft: CreditApprovalDraft;
  editable: boolean;
  onChange: (data: Partial<CreditApprovalDraft>) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const selected = collaterals.filter((item) => draft.collateralIds.includes(item.id));
  // Keep the list's order whatever order they were picked in.
  const toggle = (collateralId: string) => {
    const next = draft.collateralIds.includes(collateralId)
      ? draft.collateralIds.filter((value) => value !== collateralId)
      : [...draft.collateralIds, collateralId];
    onChange({ collateralIds: collaterals.map((item) => item.id).filter((value) => next.includes(value)) });
  };

  const select = editable ? (
    <Tooltip title={collaterals.length ? '' : 'No collateral on this application yet (Application Profile / Requirement Checklist)'}>
      <span>
        <Button
          size="small"
          disabled={!collaterals.length}
          onClick={(event) => setAnchor(event.currentTarget)}
          startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
          sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
        >
          Select Collateral
        </Button>
      </span>
    </Tooltip>
  ) : null;

  return (
    <Stack spacing={2.5} id={id} sx={{ scrollMarginTop: 96 }}>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader title="Collateral Offered" action={select} />
        {selected.length ? (
          <FieldColumnTable
            columns={editable ? [...COLUMNS, ''] : COLUMNS}
            template={editable ? `${TEMPLATE} 48px` : TEMPLATE}
            labelColumn={false}
            rows={selected.map((item) =>
              editable
                ? [
                    ...collateralRow(item),
                    // Neutral, like every remove in the app (never red).
                    <IconButton key={`${item.id}-remove`} size="small" aria-label="Remove collateral" onClick={() => toggle(item.id)} sx={{ color: '#8891A6' }}>
                      <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
                    </IconButton>,
                  ]
                : collateralRow(item)
            )}
          />
        ) : (
          <AdminTableEmptyState
            compact
            icon="solar:home-2-bold-duotone"
            title="No collateral selected"
            description={editable ? 'Use Select Collateral to pick the collateral offered for this loan.' : undefined}
          />
        )}
        <Menu
          anchorEl={anchor}
          open={!!anchor}
          onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{ paper: { sx: { borderRadius: '12px', minWidth: 320 } } }}
        >
          {collaterals.map((item) => (
            <MenuItem key={item.id} onClick={() => toggle(item.id)} sx={{ py: 0.5 }}>
              <Checkbox size="small" checked={draft.collateralIds.includes(item.id)} />
              <ListItemText
                primary={`${item.refNo || '—'} · ${item.type || '—'}`}
                secondary={item.appraisedValue == null ? item.location || 'Not yet appraised' : `${peso(item.appraisedValue)}${item.location ? ` · ${item.location}` : ''}`}
                primaryTypographyProps={{ fontSize: 13, fontWeight: 600 }}
                secondaryTypographyProps={{ fontSize: 12, color: '#8891A6' }}
              />
            </MenuItem>
          ))}
        </Menu>
      </Stack>

      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader title="Collateral Description" />
        {editable ? (
          <RichTextField
            value={draft.collateralDescription}
            placeholder="Describe the collateral — title, lot / unit, improvements, condition, encumbrances…"
            onChange={(collateralDescription) => onChange({ collateralDescription })}
          />
        ) : draft.collateralDescription.replace(/<[^>]*>/g, '').trim() ? (
          <Box
            sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, '& p': { m: 0 }, '& ul, & ol': { my: 0.5, pl: 2.5 }, '& ul': { listStyleType: 'disc' }, '& ol': { listStyleType: 'decimal' } }}
            dangerouslySetInnerHTML={{ __html: draft.collateralDescription }}
          />
        ) : (
          <Typography sx={{ fontSize: 13, color: '#8891A6' }}>—</Typography>
        )}
      </Stack>
    </Stack>
  );
}
