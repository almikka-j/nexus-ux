'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';

import { fCurrency } from 'src/utils/format-number';
import { PROVINCES, ZIP_LOCATIONS, PROVINCE_CITIES, barangaysFor } from 'src/utils/ph-address';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  StatusBadge,
  adminCardSx,
  adminFieldSx,
  AdminInlineEdit,
  formatAdminDate,
  AdminTableCard,
  AdminCardHeading,
  primaryNavyButtonSx,
  AdminCurrencyField,
  AdminTableEditRow,
  adminRowIconButtonSx,
  adminTableEditingRowSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  AdminTableEmptyState,
} from 'src/components/admin-ui';

import { AMENDMENT_STATUS_COPY } from './reviews-approval-state';
import { EMPTY_ADDRESS, composeAddress, COLLATERAL_TYPES, type AddressParts } from '../application-profile/application-profile';

import type { CollateralAmendment } from './reviews-approval-types';

// Collateral Amendments (docs/218-reviews-and-approval.md; 2026-12-10 — shown once the Memorandum
// Approval is approved): the additional collateral the memo asked for — Add Collateral (the Offered
// Collateral's fields: Type, TCT / Ref. No., Market Value, Location in parts — Real Estate only) →
// To Endorse; the Decision's Endorse to Appraisal sends it on (Endorsed — it joins the Offered
// Collateral and the Appraisal). While To Endorse a row can be edited — in place, in a row right
// under it (`AdminTableEditRow`, docs/225 G45) — or removed.

type Entry = { type: string; refNo: string; marketValue: string; parts: AddressParts };
type Saved = Pick<CollateralAmendment, 'type' | 'refNo' | 'marketValue' | 'location' | 'locationParts'>;
const blank = (): Entry => ({ type: '', refNo: '', marketValue: '', parts: EMPTY_ADDRESS });
const fromItem = (item: CollateralAmendment): Entry => ({ type: item.type, refNo: item.refNo, marketValue: item.marketValue, parts: item.locationParts ?? EMPTY_ADDRESS });
const hasLocation = (type: string) => type === 'Real Estate';
// Location only applies to Real Estate — other types save none.
const toSaved = (entry: Entry): Saved => {
  const parts = hasLocation(entry.type) ? entry.parts : EMPTY_ADDRESS;
  return { type: entry.type, refNo: entry.refNo.trim(), marketValue: entry.marketValue, location: composeAddress(parts), locationParts: parts };
};
const canSave = (entry: Entry) => !!entry.type && !!entry.refNo.trim();
// Edit forms: three per row, 12px gaps (the Application Profile's edit grid).
const grid = { display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' } };
const COLUMNS = 5;

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  // No options (e.g. a city with no barangay list) — type it instead.
  if (!options.length)
    return <TextField fullWidth size="small" label={label} value={value} onChange={(event) => onChange(event.target.value)} InputLabelProps={{ shrink: true }} sx={adminFieldSx} />;
  return (
    <TextField select fullWidth size="small" label={label} value={value} onChange={(event) => onChange(event.target.value)} InputLabelProps={{ shrink: true }} sx={adminFieldSx}>
      {options.map((option) => (
        <MenuItem key={option} value={option} sx={{ fontSize: 13.5 }}>
          {option}
        </MenuItem>
      ))}
    </TextField>
  );
}

// The Offered Collateral's fields, three per row; Location (in parts) only for Real Estate.
function CollateralFields({ entry, onChange }: { entry: Entry; onChange: (next: Entry) => void }) {
  const set = (patch: Partial<Entry>) => onChange({ ...entry, ...patch });
  const setParts = (patch: Partial<AddressParts>) => onChange({ ...entry, parts: { ...entry.parts, ...patch } });
  return (
    <Box sx={grid}>
      <Select label="Type" value={entry.type} options={COLLATERAL_TYPES} onChange={(type) => set({ type })} />
      <TextField
        fullWidth
        size="small"
        label="TCT / Ref. No."
        placeholder={entry.type === 'Real Estate' || !entry.type ? 'e.g. TCT-2024-00981' : 'e.g. Plate / Serial No.'}
        value={entry.refNo}
        onChange={(event) => set({ refNo: event.target.value })}
        InputLabelProps={{ shrink: true }}
        sx={adminFieldSx}
      />
      <AdminCurrencyField label="Market Value" value={entry.marketValue} onChange={(marketValue) => set({ marketValue })} sx={adminFieldSx} />
      {hasLocation(entry.type) && (
        <>
          <Select label="Province" value={entry.parts.province} options={PROVINCES} onChange={(province) => setParts({ province, city: '', barangay: '' })} />
          <Select label="City / Municipality" value={entry.parts.city} options={PROVINCE_CITIES[entry.parts.province] ?? []} onChange={(city) => setParts({ city, barangay: '' })} />
          <Select label="Barangay" value={entry.parts.barangay} options={barangaysFor(entry.parts.province, entry.parts.city)} onChange={(barangay) => setParts({ barangay })} />
          <Box sx={{ gridColumn: { md: 'span 2' } }}>
            <TextField
              fullWidth
              size="small"
              label="House / Unit No., Street"
              placeholder="123 Mabini St."
              value={entry.parts.street}
              onChange={(event) => setParts({ street: event.target.value })}
              InputLabelProps={{ shrink: true }}
              sx={adminFieldSx}
            />
          </Box>
          <TextField
            fullWidth
            size="small"
            label="Zip Code"
            placeholder="1121"
            value={entry.parts.zip}
            onChange={(event) => {
              const zip = event.target.value.replace(/\D/g, '').slice(0, 4);
              const known = ZIP_LOCATIONS[zip];
              setParts(known ? { zip, province: known.province, city: known.city, barangay: known.barangays.includes(entry.parts.barangay) ? entry.parts.barangay : '' } : { zip });
            }}
            InputLabelProps={{ shrink: true }}
            sx={adminFieldSx}
          />
        </>
      )}
    </Box>
  );
}

export function CollateralAmendmentsCard({
  amendments,
  onAdd,
  onUpdate,
  onRemove,
  editable = true,
}: {
  amendments: CollateralAmendment[];
  /** Only while the approved memo's collateral is being added (earlier rounds read only). */
  editable?: boolean;
  onAdd: (entry: Saved) => void;
  onUpdate: (id: string, entry: Saved) => void;
  onRemove: (id: string) => void;
}) {
  const [adding, setAdding] = useState<Entry | null>(null);
  const [editing, setEditing] = useState<{ id: string; entry: Entry } | null>(null);
  const [removing, setRemoving] = useState<CollateralAmendment | null>(null);
  const busy = !!adding || !!editing;

  return (
    <Box id="reviews-approval-collateral" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading
        title="Collateral Amendments"
        subtitle={
          editable
            ? 'The memo is approved — add the collateral it asked for, then Endorse to Appraisal in the Decision below: it joins the Offered Collateral and goes to the Appraisal.'
            : 'Collateral endorsed to the Appraisal in an earlier round.'
        }
        // A card-header action: solid navy, small — like the Approval Letter's For Document Signing
        // just above (and Add bank statement). Hidden while a row is being added or edited.
        action={
          editable && !busy ? (
            <Button
              size="small"
              variant="contained"
              onClick={() => setAdding(blank())}
              startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={16} />}
              sx={{ ...primaryNavyButtonSx, px: 1.75, py: 0.5, fontSize: 12.5 }}
            >
              Add Collateral
            </Button>
          ) : undefined
        }
      />
      <Stack spacing={1.5}>
        {adding && (
          <AdminInlineEdit
            saveLabel="Add Collateral"
            saveDisabled={!canSave(adding)}
            onCancel={() => setAdding(null)}
            onSave={() => {
              onAdd(toSaved(adding));
              setAdding(null);
            }}
          >
            <CollateralFields entry={adding} onChange={setAdding} />
          </AdminInlineEdit>
        )}
        {amendments.length ? (
          <AdminTableCard compact>
            <TableHead>
              <TableRow sx={adminTableHeadRowSx}>
                <TableCell sx={{ width: 200 }}>Collateral</TableCell>
                <TableCell>Location</TableCell>
                <TableCell align="right" sx={{ width: 150 }}>
                  Market Value
                </TableCell>
                <TableCell sx={{ width: 170 }}>Status</TableCell>
                <TableCell align="right" sx={{ width: 88 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {amendments.map((item) => {
                const copy = AMENDMENT_STATUS_COPY[item.status];
                const open = editing?.id === item.id;
                return [
                  <TableRow key={item.id} sx={{ ...adminTableBodyRowSx(), ...(open && adminTableEditingRowSx) }}>
                    <TableCell>
                      <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }} noWrap title={item.refNo}>
                        {item.refNo}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{item.type}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13, color: '#5A6273', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} title={item.location}>
                        {item.location || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ fontSize: 13, fontWeight: 700, color: '#1C2A6E', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {item.marketValue ? fCurrency(Number(item.marketValue)) : '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={copy.tone} label={copy.label} />
                      {item.decidedAt && <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 0.25 }}>{formatAdminDate(item.decidedAt, { time: true })}</Typography>}
                      {item.remarks && (
                        <Typography sx={{ fontSize: 12, color: '#5A6273' }} title={item.remarks} noWrap>
                          {item.remarks}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {/* Edit / Remove — neutral navy (never red); only while still asked of the client. */}
                      {editable && item.status === 'pending' && (
                        <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                          <IconButton
                            size="small"
                            aria-label={`Edit ${item.refNo}`}
                            disabled={busy}
                            onClick={() => setEditing({ id: item.id, entry: fromItem(item) })}
                            sx={adminRowIconButtonSx}
                          >
                            <Iconify icon="solar:pen-bold-duotone" width={18} />
                          </IconButton>
                          <IconButton size="small" aria-label={`Remove ${item.refNo}`} disabled={busy} onClick={() => setRemoving(item)} sx={adminRowIconButtonSx}>
                            <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
                          </IconButton>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>,
                  // The edit, right under its row — full width, the expandable-row detail's grey.
                  open && editing && (
                    <AdminTableEditRow
                      key={`${item.id}-edit`}
                      colSpan={COLUMNS}
                      saveDisabled={!canSave(editing.entry)}
                      onCancel={() => setEditing(null)}
                      onSave={() => {
                        onUpdate(item.id, toSaved(editing.entry));
                        setEditing(null);
                      }}
                    >
                      <CollateralFields entry={editing.entry} onChange={(entry) => setEditing({ id: item.id, entry })} />
                    </AdminTableEditRow>
                  ),
                ];
              })}
            </TableBody>
          </AdminTableCard>
        ) : (
          !adding && <AdminTableEmptyState compact icon="solar:home-2-bold-duotone" title="No collateral added yet" />
        )}
      </Stack>

      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.refNo ?? 'this collateral'}?`}
        content="It is no longer asked of the client."
        action={
          <Button
            variant="contained"
            onClick={() => {
              if (removing) onRemove(removing.id);
              setRemoving(null);
            }}
            sx={confirmDialogActionToneSx.default}
          >
            Remove
          </Button>
        }
      />
    </Box>
  );
}
