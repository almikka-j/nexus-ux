'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { AiReviewBox, AiControlStatement, outlinedNavyButtonSx } from 'src/components/admin-ui';

import { cardSx, CallReportCardHeading } from './call-report-types';
import { buildCallSummary, buildCallReportAiExceptions } from './call-report-summary';
import {
  buildCallReportAiRecommendation,
  buildCallReportVariance,
  CALL_REPORT_RISK_STYLES,
  CALL_REPORT_CONTROL_STATEMENT,
} from './call-report-risk';
import { AiVariance } from './call-report-ai-variance';

// ----------------------------------------------------------------------
// PDF section 8: NEXUS System Validation / Exception Handoff — titled
// "AI review, summary & recommendation" on-page instead, matching the
// naming convention used for the equivalent AI section on Initial Credit
// Checking. AI Summary / AI Exceptions / AI Recommendation are computed on
// demand (via "Refresh AI Review") and stored on CallReport, same
// convention as every other field on this page, rather than recomputed
// silently on every render.
// ----------------------------------------------------------------------

export function SystemValidationCard() {
  const { review, setCallReport } = useAdmin();
  const { callReport } = review;
  const { signUpData } = useRegistration();

  const refreshAiReview = () => {
    const summary = buildCallSummary(callReport, signUpData);
    const exceptions = buildCallReportAiExceptions(callReport);
    const recommendation = buildCallReportAiRecommendation(callReport);
    const variance = buildCallReportVariance(callReport);
    setCallReport({
      aiSummary: summary,
      aiExceptions: exceptions,
      aiRecommendation: recommendation.text,
      aoVsSystemVariance: variance.status,
      varianceExplanation: variance.explanation,
    });
  };

  const currentRecommendation = buildCallReportAiRecommendation(callReport);
  const riskStyle = CALL_REPORT_RISK_STYLES[currentRecommendation.level];
  const currentVariance = buildCallReportVariance(callReport);

  return (
    <Box sx={cardSx}>
      <CallReportCardHeading
        title="AI Review, Summary & Recommendation"
        subtitle="System-generated validation only. AI / automated rules are advisory and must not replace authorized credit, compliance, or approval judgment."
        icon={<Iconify icon="solar:magic-stick-3-bold-duotone" width={18} sx={{ color: '#8891A6' }} />}
        action={
          <Button
            onClick={refreshAiReview}
            variant="outlined"
            startIcon={<Iconify icon="solar:refresh-bold-duotone" width={18} />}
            sx={{ ...outlinedNavyButtonSx, px: 2, flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            Refresh AI Review
          </Button>
        }
      />

      <Stack spacing={2}>
        <AiReviewBox title="AI Summary">
          {callReport.aiSummary || 'Click "Refresh AI Review" to generate a summary.'}
        </AiReviewBox>

        <AiReviewBox title="AI Exceptions / Inconsistencies">
          {callReport.aiExceptions || 'Click "Refresh AI Review" to check for exceptions.'}
        </AiReviewBox>

        <AiReviewBox title="AI Recommendation" risk={riskStyle}>
          {callReport.aiRecommendation || currentRecommendation.text}
        </AiReviewBox>

        <AiReviewBox title="AO vs. System Assessment Variance">
          <AiVariance
            variance={currentVariance}
            explanation={callReport.varianceExplanation}
            empty='Enter an AO Preliminary Risk rating above and click "Refresh AI Review" to compare it against the system assessment.'
          />
        </AiReviewBox>

        <AiControlStatement text={CALL_REPORT_CONTROL_STATEMENT} />
      </Stack>
    </Box>
  );
}
