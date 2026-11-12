'use client';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { profileCompleteness } from './application-profile';

/** The live application's profile completeness, and what decides it. */
export function useApplicationProfileStatus() {
  const { application } = useRegistration();
  const { review } = useAdmin();
  const context = {
    isBusinessLoan:
      application.loanType === 'business' || application.financialInfo?.employmentStatus === 'Business Owner',
    hasCollateral: application.financialInfo?.hasCollateral === 'yes',
  };
  return { context, ...profileCompleteness(review.applicationProfile, context) };
}
