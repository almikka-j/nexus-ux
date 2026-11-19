'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

import { StatusBadge } from './status-badge';
import { TONE_COLORS } from './admin-tokens';
import { SCREENING_RISK_STYLES } from './ai-review-tokens';
import { AiReviewBox, aiReviewTextSx, aiReviewLabelSx, AiControlStatement } from './ai-review-box';
import {
  REVIEW_BASIS_LABELS,
  RECOMMENDED_ACTION_LABELS,
} from '../../sections/admin/initial-credit-checking-risk';
import type {
  InitialCreditCheckingResult,
  RecommendedActionCode,
} from '../../sections/admin/initial-credit-checking-risk';

// ----------------------------------------------------------------------
// Shared rendering of an InitialCreditCheckingResult — the *rich* body of
// the AI review card (Overall Assessment + AI Summary sub-groups +
// Recommended Action + Review Basis + Required Verification). Rendered by
// AiReviewCard when the caller passes rich content, and directly by the
// Initial Credit Checking Result modal. Pure presentation; all computation
// lives in initial-credit-checking-risk.ts.
//
// The risk-level style map now lives in ./ai-review-tokens.ts as
// SCREENING_RISK_STYLES; re-exported here under its old name for any
// existing importer.
// ----------------------------------------------------------------------

export { SCREENING_RISK_STYLES as RISK_LEVEL_STYLES } from './ai-review-tokens';

const SCREENING_CONTROL_STATEMENT =
  'This AI-generated result is an advisory risk-screening output only. It does not ' +
  'constitute loan approval, disapproval, or a policy waiver. All findings, ' +
  'exceptions, and recommendations must be independently validated by authorized ' +
  'Credit personnel.';

const NO_ADDITIONAL_VERIFICATION_LABEL = 'No additional verification identified during initial screening.';

// Each AI Recommended Action code maps to the same success/warning/error
// semantic tones as the rest of the admin app (TONE_COLORS), rather than
// reusing the risk-level color — the action is a distinct verdict from the
// risk level (e.g. "elevated" risk can still resolve to "for further
// review", a warning tone, not the risk level's own color).
const RECOMMENDED_ACTION_TONES: Record<
  RecommendedActionCode,
  { tone: keyof typeof TONE_COLORS; icon: string }
> = {
  'clear-to-proceed': { tone: 'success', icon: 'solar:check-circle-bold-duotone' },
  'proceed-subject-to-verification': { tone: 'info', icon: 'solar:shield-check-bold-duotone' },
  'for-further-credit-review': { tone: 'warning', icon: 'solar:magnifer-bold-duotone' },
  'on-hold': { tone: 'neutral', icon: 'solar:pause-circle-bold-duotone' },
  'policy-exception': { tone: 'warning', icon: 'solar:danger-triangle-bold-duotone' },
  'does-not-meet-initial-rac': { tone: 'error', icon: 'solar:close-circle-bold-duotone' },
};

// Each AI Summary sub-section gets its own icon/color instead of inheriting
// the risk banner's single color, so a reviewer can tell "favorable" from
// "adverse" from "missing" at a glance instead of reading every line.
const SUMMARY_GROUP_STYLES: Record<string, { icon: string; color: string }> = {
  favorable: { icon: 'solar:check-circle-bold-duotone', color: TONE_COLORS.success.text },
  adverse: { icon: 'solar:danger-triangle-bold-duotone', color: TONE_COLORS.error.text },
  discrepancy: { icon: 'solar:question-circle-bold-duotone', color: TONE_COLORS.warning.text },
  missing: { icon: 'solar:file-remove-bold-duotone', color: TONE_COLORS.neutral.text },
};

// One AI Summary sub-section ("Key favorable findings", "Key adverse
// findings", etc.) — hidden entirely when empty, so a clean result doesn't
// show three empty "adverse/discrepancy/missing" headings with nothing
// under them.
function AiSummaryGroup({
  label,
  items,
  kind,
}: {
  label: string;
  items: string[];
  kind: keyof typeof SUMMARY_GROUP_STYLES;
}) {
  if (items.length === 0) return null;
  const { icon, color } = SUMMARY_GROUP_STYLES[kind];
  return (
    <Box>
      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.5 }}>
        <Iconify icon={icon} width={14} sx={{ color }} />
        <Typography sx={{ fontSize: 12, fontWeight: 700, color }}>{label}</Typography>
      </Stack>
      <Stack spacing={0.4} sx={{ pl: 2.75 }}>
        {items.map((item) => (
          <Typography key={item} sx={aiReviewTextSx}>
            {item}
          </Typography>
        ))}
      </Stack>
    </Box>
  );
}

export function AiRecommendationSummary({
  result,
  compact = false,
}: {
  result: InitialCreditCheckingResult;
  compact?: boolean;
}) {
  const riskStyle = SCREENING_RISK_STYLES[result.riskLevel];
  const actionTone = RECOMMENDED_ACTION_TONES[result.recommendedAction];
  const risk = { ...riskStyle, label: `${riskStyle.label} risk` };

  return (
    <Stack spacing={compact ? 1.5 : 2}>
      <AiReviewBox title="Overall Assessment" risk={risk}>
        <Typography sx={{ ...aiReviewTextSx, mb: 1.5 }}>{result.overallAssessment}</Typography>
        <Divider sx={{ borderColor: '#EEF0F5', mb: 1.5 }} />
        <Typography sx={{ ...aiReviewLabelSx, mb: 1 }}>AI Summary</Typography>
        <Stack spacing={1}>
          <AiSummaryGroup label="Key favorable findings" items={result.favorableFindings} kind="favorable" />
          <AiSummaryGroup label="Key adverse findings" items={result.adverseFindings} kind="adverse" />
          <AiSummaryGroup
            label="Discrepancies or items requiring verification"
            items={result.discrepancies}
            kind="discrepancy"
          />
          <AiSummaryGroup label="Missing information" items={result.missingInformation} kind="missing" />
        </Stack>
      </AiReviewBox>

      <AiReviewBox title="AI Recommendation">
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{
            display: 'inline-flex',
            px: 1.5,
            py: 0.6,
            borderRadius: '10px',
            bgcolor: TONE_COLORS[actionTone.tone].bg,
            mb: 1.25,
          }}
        >
          <Iconify icon={actionTone.icon} width={16} sx={{ color: TONE_COLORS[actionTone.tone].text }} />
          <Typography sx={{ fontSize: 13, fontWeight: 800, color: TONE_COLORS[actionTone.tone].text }}>
            {RECOMMENDED_ACTION_LABELS[result.recommendedAction]}
          </Typography>
        </Stack>
        <Typography sx={{ ...aiReviewTextSx, mb: 1.5 }}>{result.reasonForRecommendation}</Typography>
        <Divider sx={{ borderColor: '#EEF0F5', mb: 1.5 }} />
        <Typography sx={{ ...aiReviewLabelSx, mb: 1 }}>AI Review Basis</Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {result.reviewBasis.map((tag) => (
            <StatusBadge key={tag} tone="neutral" label={REVIEW_BASIS_LABELS[tag]} />
          ))}
        </Stack>
      </AiReviewBox>

      <AiReviewBox title="Required Verification or Next Steps">
        {result.requiredVerification.length === 0 ? (
          <Stack direction="row" spacing={1} alignItems="center">
            <Iconify icon="solar:check-circle-bold-duotone" width={16} sx={{ color: TONE_COLORS.success.text }} />
            <Typography sx={aiReviewTextSx}>{NO_ADDITIONAL_VERIFICATION_LABEL}</Typography>
          </Stack>
        ) : (
          <Stack spacing={0.75}>
            {result.requiredVerification.map((item) => (
              <Stack key={item} direction="row" spacing={1} alignItems="flex-start">
                <Iconify icon="solar:round-arrow-right-bold-duotone" width={14} sx={{ color: '#B0B8CC', mt: 0.25, flexShrink: 0 }} />
                <Typography sx={aiReviewTextSx}>{item}</Typography>
              </Stack>
            ))}
          </Stack>
        )}
      </AiReviewBox>

      <AiControlStatement text={SCREENING_CONTROL_STATEMENT} />
    </Stack>
  );
}
