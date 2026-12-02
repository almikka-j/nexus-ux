'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import {
  FieldTable,
  StatusBadge,
  adminCardSx,
  adminPageSx,
  FieldTableRow,
  AdminNotice,
  AdminChoiceTabs,
  AdminSectionNav,
  adminTypographySx,
  primaryNavyButtonSx,
} from 'src/components/admin-ui';

import {
  DIGEST_REMINDER_TAGS,
  SINGLE_REMINDER_TAGS,
  DIGEST_REMINDER_SAMPLE,
  SINGLE_REMINDER_SAMPLE,
  buildDigestReminderEmail,
  LOAN_APPROVAL_TAGS,
  LOAN_APPROVAL_SAMPLE,
  buildSingleReminderEmail,
  buildLoanApprovalEmail,
} from './approval-reminder-templates';

import type { EmailTemplateOutput } from './approval-reminder-templates';

// ----------------------------------------------------------------------
// Email Templates (docs/245-email-templates.md): a reference page for the
// developers — not part of the loan workflow. The templates are listed on
// the left; each shows when it is sent, its subject, a preview with sample
// data, and the HTML source with {{merge_tags}} to copy.
// ----------------------------------------------------------------------

type TemplateDef = {
  id: string;
  /** Short name for the list on the left. */
  label: string;
  name: string;
  summary: string;
  trigger: string;
  to: string;
  /** Attached file, if any (e.g. the Approval Letter). */
  attachment?: string;
  sample: EmailTemplateOutput;
  source: EmailTemplateOutput;
  tags: string[];
};

const TEMPLATES: TemplateDef[] = [
  {
    id: 'template-single-reminder',
    label: 'Reminder — per application',
    name: 'Approval reminder — per application',
    summary: 'One email per application whose approval has stayed pending too long.',
    trigger: 'An approval assigned to a Head stays pending past {{threshold_days}} days.',
    to: 'The Head assigned to that approval ({{head_name}}).',
    sample: buildSingleReminderEmail(SINGLE_REMINDER_SAMPLE),
    source: buildSingleReminderEmail(SINGLE_REMINDER_TAGS),
    tags: ['logo_url', 'logo_white_url', 'year', 'head_name', 'application_no', 'borrower_name', 'loan_type', 'loan_amount', 'approval_name', 'submitted_by', 'submitted_on', 'days_pending', 'review_url', 'threshold_days'],
  },
  {
    id: 'template-digest-reminder',
    label: 'Reminder — grouped',
    name: 'Approval reminder — grouped',
    summary: 'One email listing every application waiting too long on the same Head, oldest first.',
    trigger: 'A Head has one or more approvals pending past {{threshold_days}} days (sent as one summary).',
    to: 'The Head ({{head_name}}).',
    sample: buildDigestReminderEmail(DIGEST_REMINDER_SAMPLE),
    source: buildDigestReminderEmail(DIGEST_REMINDER_TAGS),
    tags: ['logo_url', 'logo_white_url', 'year', 'head_name', 'total_pending', 'oldest_days_pending', 'threshold_days', 'approvals_url', 'applications[] → application_no, borrower_name, approval_name, loan_amount, days_pending, review_url'],
  },
  // To the client (2026-12-03) — Reviews and Approval.
  {
    id: 'template-loan-approval',
    label: 'Loan approval (client)',
    name: 'Loan approval — to the client',
    summary: 'Tells the borrower the loan is approved, with the approved terms and the Approval Letter attached; flags additional collateral when the approval needs it.',
    trigger: 'Reviews and Approval — after the officer has called the borrower and generated the Approval Letter.',
    to: 'The borrower ({{borrower_name}}), from the account officer.',
    attachment: 'The Approval Letter (PDF), generated in Reviews and Approval.',
    sample: buildLoanApprovalEmail(LOAN_APPROVAL_SAMPLE),
    source: buildLoanApprovalEmail(LOAN_APPROVAL_TAGS),
    tags: ['logo_url', 'logo_white_url', 'year', 'borrower_name', 'application_no', 'loan_type', 'approved_amount', 'loan_term', 'interest_rate', 'collateral', 'additional_collateral (optional — row and paragraph left out when blank)', 'officer_name', 'officer_phone', 'branch'],
  },
];

const NAV_ITEMS = TEMPLATES.map((template) => ({ id: template.id, label: template.label }));

function TemplateCard({ template }: { template: TemplateDef }) {
  const [view, setView] = useState<'preview' | 'html'>('preview');
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(template.source.html).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <Box id={template.id} sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1.5} sx={{ mb: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={adminTypographySx.cardTitle}>{template.name}</Typography>
          <Typography sx={adminTypographySx.denseSubtitle}>{template.summary}</Typography>
        </Box>
        <AdminChoiceTabs
          value={view}
          options={[
            { value: 'preview', label: 'Preview' },
            { value: 'html', label: 'HTML' },
          ]}
          onChange={setView}
        />
      </Stack>

      <FieldTable>
        <FieldTableRow pairs={[['When sent', template.trigger]]} />
        <FieldTableRow pairs={[['To', template.to]]} />
        <FieldTableRow pairs={[['Subject', template.source.subject]]} />
        <FieldTableRow pairs={[['Preheader', template.source.preheader]]} />
        {template.attachment && <FieldTableRow pairs={[['Attachment', template.attachment]]} />}
      </FieldTable>

      <Box sx={{ mt: 2 }}>
        {view === 'preview' ? (
          <Box sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', overflow: 'hidden', bgcolor: '#F5F6FA' }}>
            <Box sx={{ px: 2, py: 1.25, borderBottom: '1px solid #EEF0F5', bgcolor: 'common.white' }}>
              <Typography sx={{ fontSize: 12, color: '#8891A6' }}>Sample — subject</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{template.sample.subject}</Typography>
            </Box>
            <Box
              component="iframe"
              title={`${template.name} preview`}
              srcDoc={template.sample.html}
              sx={{ display: 'block', width: 1, height: 760, border: 0 }}
            />
          </Box>
        ) : (
          <Box sx={{ position: 'relative' }}>
            <Button
              size="small"
              variant="contained"
              onClick={copy}
              startIcon={<Iconify icon={copied ? 'solar:check-circle-bold-duotone' : 'solar:copy-bold-duotone'} width={16} />}
              sx={{ position: 'absolute', top: 10, right: 10, ...primaryNavyButtonSx }}
            >
              {copied ? 'Copied' : 'Copy HTML'}
            </Button>
            <Box
              component="pre"
              sx={{
                m: 0,
                p: 2,
                pt: 6,
                maxHeight: 520,
                overflow: 'auto',
                borderRadius: '12px',
                bgcolor: '#14172A',
                color: '#E4E9FD',
                fontSize: 12,
                lineHeight: 1.55,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {template.source.html}
            </Box>
          </Box>
        )}
      </Box>

      <Typography sx={{ ...adminTypographySx.fieldLabel, mt: 2, mb: 1 }}>Merge tags</Typography>
      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
        {template.tags.map((name) => (
          <StatusBadge key={name} tone="neutral" label={`{{${name}}}`} />
        ))}
      </Stack>
    </Box>
  );
}

export function EmailTemplatesView() {
  const [selectedId, setSelectedId] = useState(TEMPLATES[0].id);
  const selected = TEMPLATES.find((template) => template.id === selectedId) ?? TEMPLATES[0];
  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {/* Same page header as the other admin pages. */}
      <Stack spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography sx={adminTypographySx.pageTitle}>Email Templates</Typography>
          <Typography sx={{ ...adminTypographySx.pageSubtitle, mt: 0.5 }}>
            Design reference for the system emails, for the developers.
          </Typography>
        </Box>
        <AdminNotice tone="info" title="Still to be decided">
          The reminder threshold, how often it repeats, and which Head receives each approval; whether the loan approval email is sent by the system or by the officer.
        </AdminNotice>
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
        <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 } }}>
          {/* A picker: clicking a template swaps the card on the right. */}
          <AdminSectionNav items={NAV_ITEMS} title="Templates" value={selectedId} onSelect={setSelectedId} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, width: 1 }}>
          <TemplateCard key={selected.id} template={selected} />
        </Box>
      </Stack>
    </Container>
  );
}
