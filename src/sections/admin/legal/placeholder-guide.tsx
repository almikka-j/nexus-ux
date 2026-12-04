'use client';

import type { ReactNode } from 'react';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { Iconify } from 'src/components/iconify';
import { adminFieldSx } from 'src/components/admin-ui';

import { SYSTEM_FIELDS, AUTOMATIC_SUFFIXES, SYSTEM_FIELD_GROUPS } from './template-placeholders';

// The Placeholder Guide (Legal Document Management, 2026-12-04): every placeholder a .docx
// template may use — the system fields (searchable; click one to copy it), typed fields, the
// automatic forms, signatory, image and list. Beside the upload in the Add / Edit modal, and in a
// side panel from the page.

/** A placeholder as the template writes it — monospace chip; click copies it. */
export function PlaceholderChip({ name, tone = 'neutral', copy = true }: { name: string; tone?: 'neutral' | 'warning' | 'error'; copy?: boolean }) {
  const [copied, setCopied] = useState(false);
  const text = name.startsWith('${') || name.startsWith('{{') ? name : `\${${name}}`;
  const colors = {
    neutral: { bg: '#F5F6FA', border: '#E1E4ED', color: '#14172A' },
    warning: { bg: '#FFFAEB', border: '#FEDF89', color: '#B54708' },
    error: { bg: '#FEF3F2', border: '#FECDCA', color: '#B42318' },
  }[tone];
  const chip = (
    <Box
      component={copy ? 'button' : 'span'}
      type={copy ? 'button' : undefined}
      onClick={
        copy
          ? () => {
              navigator.clipboard?.writeText(text).catch(() => undefined);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }
          : undefined
      }
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        px: 0.75,
        py: 0.25,
        borderRadius: '6px',
        border: `1px solid ${colors.border}`,
        bgcolor: colors.bg,
        color: colors.color,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 12.5,
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        cursor: copy ? 'pointer' : 'default',
        ...(copy && { '&:hover': { borderColor: '#1C2A6E' } }),
      }}
    >
      {text}
    </Box>
  );
  return copy ? <Tooltip title={copied ? 'Copied' : 'Copy'}>{chip}</Tooltip> : chip;
}

function GuideBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ pt: 2, mt: 2, borderTop: '1px solid #EEF0F5' }}>
      <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#14172A', textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>{title}</Typography>
      <Typography component="div" sx={{ fontSize: 12.5, color: '#5A6273', lineHeight: 1.7 }}>
        {children}
      </Typography>
    </Box>
  );
}

export function PlaceholderGuide() {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const matches = SYSTEM_FIELDS.filter(
    (field) => !query || `${field.key} ${field.label} ${field.description}`.toLowerCase().includes(query)
  );

  return (
    <Box>
      <Typography sx={{ fontSize: 12.5, color: '#5A6273', lineHeight: 1.6 }}>
        Write placeholders in the Word file as <PlaceholderChip name="name" copy={false} /> — letters, numbers and _ only, no
        spaces. Click a placeholder to copy it.
      </Typography>

      <GuideBlock title="System fields — from the application">
        Only these names; a name with a dot that is not listed is flagged as unknown.
        <TextField
          fullWidth
          size="small"
          placeholder="Search system fields"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Iconify icon="solar:magnifer-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
              </InputAdornment>
            ),
          }}
          sx={{ ...adminFieldSx, mt: 1, mb: 0.5 }}
        />
        {SYSTEM_FIELD_GROUPS.map((group) => {
          const fields = matches.filter((field) => field.group === group);
          if (!fields.length) return null;
          return (
            <Box key={group} sx={{ mt: 1.25 }}>
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#8891A6', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{group}</Typography>
              <Stack spacing={0.75} sx={{ mt: 0.5 }}>
                {fields.map((field) => (
                  <Box key={field.key}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <PlaceholderChip name={field.key} />
                      <Typography component="span" sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256' }}>
                        {field.label}
                      </Typography>
                    </Stack>
                    <Typography sx={{ fontSize: 12, color: '#8891A6', lineHeight: 1.5 }}>
                      {field.description} · e.g. {field.sample}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          );
        })}
        {!matches.length && <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: 1 }}>No system field matches.</Typography>}
      </GuideBlock>

      <GuideBlock title="Typed fields — the officer fills in">
        Any other name, e.g. <PlaceholderChip name="spouse_name" />, becomes a typed field. After uploading, give it a label,
        a type (text, number, amount, date, signatory, image), a default, whether it is required and a help text.
      </GuideBlock>

      <GuideBlock title="Automatic forms">
        Add a suffix to an amount, number, date or signatory field — typed or system:
        <Stack spacing={0.75} sx={{ mt: 1 }}>
          {AUTOMATIC_SUFFIXES.map((rule) => (
            <Box key={rule.suffix}>
              <PlaceholderChip name={rule.example} />
              <Typography sx={{ fontSize: 12, color: '#8891A6', lineHeight: 1.5 }}>
                {rule.suffix} of {rule.on.join(' / ')} · {rule.reads}
              </Typography>
            </Box>
          ))}
        </Stack>
      </GuideBlock>

      <GuideBlock title="Signatory">
        A typed field of type signatory, e.g. <PlaceholderChip name="mortgagee_signatory" /> (the name) and{' '}
        <PlaceholderChip name="mortgagee_signatory_position" /> (the position). Pick its default (e.g. the President) in the
        Typed Fields table; the officer can change it.
      </GuideBlock>

      <GuideBlock title="Image / screenshot">
        A typed field of type image (names with image, screenshot, photo or scan start as one). Give its size in the
        template: <PlaceholderChip name="title_screenshot:15cm" /> or <PlaceholderChip name="title_screenshot:15cm:10cm" />{' '}
        (width, height — max 22cm); a plain <PlaceholderChip name="title_screenshot" /> is 15cm wide. Up to 10 images per
        field, printed one after another.
      </GuideBlock>

      <GuideBlock title="Lists">
        <PlaceholderChip name="collateral.list" /> — every offered collateral, one per line.
      </GuideBlock>

      <GuideBlock title="Not accepted">
        Spaces or symbols (<PlaceholderChip name="${spouse name}" tone="error" copy={false} />), the old format (
        <PlaceholderChip name="{{name}}" tone="error" copy={false} />), a missing closing brace, and system names not in
        the list above (<PlaceholderChip name="aplication.no" tone="warning" copy={false} />).
      </GuideBlock>
    </Box>
  );
}
