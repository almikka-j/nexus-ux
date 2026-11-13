'use client';

import { useRef, useEffect } from 'react';

import Box from '@mui/material/Box';
import Radio from '@mui/material/Radio';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { AdminLabeledField } from 'src/components/admin-ui';

import { computeLoanPackage } from './call-report-loan-calcs';
import {
  cardSx,
  fieldSx,
  CallReportCardHeading,
  LOAN_FACILITY_OPTIONS,
  REQUIRED_DOC_SET_OPTIONS,
  PROPOSAL_COMPUTATION_TYPE_OPTIONS,
  PROPOSAL_INTEREST_RATE_BASIS_OPTIONS,
} from './call-report-types';

import type { Option } from './call-report-types';

// ----------------------------------------------------------------------
// PDF section 6 (the PDF's own section number): Proposed Loan Package,
// laid out like the staging app — labels above the fields
// (AdminLabeledField, G28), two columns:
//   Proposed Facility / Product · Set Required Doc
//   Original Requested Amount · Proposed Loan Amount
//   Interest Rate · Proposed Loan Term
//   Interest Rate Basis, Computation Type (radios)
//   Estimated Monthly Amortization · Maturity Value (computed)
// Original Requested Amount defaults once from the applicant's own
// application.financialInfo.desiredLoanAmount. The amortization and the
// maturity value are computed (call-report-loan-calcs.ts); the amortization
// is also saved on the call report for the report view.
// ----------------------------------------------------------------------

const gridSx = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } };

function SelectField({
  label,
  InputLabelProps,
  value,
  placeholder,
  options,
  onChange,
}: {
  value: string;
  placeholder: string;
  options: Option<string>[];
  onChange: (value: string) => void;
  /** Set by AdminLabeledField: the name on the border. */
  label?: React.ReactNode;
  InputLabelProps?: object;
}) {
  return (
    <TextField
      select
      label={label}
      InputLabelProps={InputLabelProps}
      fullWidth
      value={value}
      onChange={(event) => onChange(event.target.value)}
      SelectProps={{ displayEmpty: true }}
      sx={fieldSx}
    >
      <MenuItem value="" disabled>
        {placeholder}
      </MenuItem>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
// AdminLabeledField puts the label on this field's border.
SelectField.outlinedLabel = true;

function RadioOptions({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Option<string>[];
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup row value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <FormControlLabel
          key={option.value}
          value={option.value}
          control={<Radio size="small" />}
          label={<Typography sx={{ fontSize: 13 }}>{option.label}</Typography>}
        />
      ))}
    </RadioGroup>
  );
}

const peso = { startAdornment: <InputAdornment position="start">₱</InputAdornment> };

export function ProposedLoanPackageCard() {
  const { review, setCallReport } = useAdmin();
  const { callReport } = review;
  const { application } = useRegistration();

  const didDefault = useRef(false);
  useEffect(() => {
    if (didDefault.current) return;
    if (callReport.originalRequestedAmount) {
      didDefault.current = true;
      return;
    }
    const desired = application.financialInfo?.desiredLoanAmount;
    if (desired) {
      didDefault.current = true;
      setCallReport({ originalRequestedAmount: String(desired) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [application.financialInfo?.desiredLoanAmount]);

  const figures = computeLoanPackage({
    amount: callReport.proposedLoanAmount,
    rate: callReport.proposalInterestRate,
    basis: callReport.proposalInterestRateBasis,
    months: callReport.proposedLoanTermMonths,
    type: callReport.proposalComputationType,
  });
  const amortization = figures ? figures.amortization.toFixed(2) : '';

  // Keep the saved amortization in step with the computed one.
  useEffect(() => {
    if (amortization && amortization !== callReport.estimatedMonthlyAmortization) {
      setCallReport({ estimatedMonthlyAmortization: amortization });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amortization]);

  return (
    <Box sx={cardSx}>
      <CallReportCardHeading
        title="Proposed Loan Package"
        subtitle="The preliminary package the officer is proposing based on this call."
      />

      <Box sx={gridSx}>
        <AdminLabeledField label="Proposed Facility / Product">
          <SelectField
            value={callReport.proposedFacilityProduct}
            placeholder="Select facility / product"
            options={LOAN_FACILITY_OPTIONS}
            onChange={(value) => setCallReport({ proposedFacilityProduct: value })}
          />
        </AdminLabeledField>
        <AdminLabeledField label="Set Required Doc">
          <SelectField
            value={callReport.requiredDocSet}
            placeholder="Select required doc"
            options={REQUIRED_DOC_SET_OPTIONS}
            onChange={(value) => setCallReport({ requiredDocSet: value as typeof callReport.requiredDocSet })}
          />
        </AdminLabeledField>

        <AdminLabeledField label="Original Requested Amount">
          <TextField
            fullWidth
            value={callReport.originalRequestedAmount}
            onChange={(event) => setCallReport({ originalRequestedAmount: event.target.value })}
            InputProps={peso}
            sx={fieldSx}
          />
        </AdminLabeledField>
        <AdminLabeledField label="Proposed Loan Amount">
          <TextField
            fullWidth
            value={callReport.proposedLoanAmount}
            onChange={(event) => setCallReport({ proposedLoanAmount: event.target.value })}
            InputProps={peso}
            sx={fieldSx}
          />
        </AdminLabeledField>

        <AdminLabeledField label="Interest Rate">
          <TextField
            fullWidth
            value={callReport.proposalInterestRate}
            onChange={(event) => setCallReport({ proposalInterestRate: event.target.value })}
            InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
            sx={fieldSx}
          />
        </AdminLabeledField>
        <AdminLabeledField label="Proposed Loan Term">
          <TextField
            fullWidth
            value={callReport.proposedLoanTermMonths}
            onChange={(event) => setCallReport({ proposedLoanTermMonths: event.target.value })}
            InputProps={{ endAdornment: <InputAdornment position="end">months</InputAdornment> }}
            sx={fieldSx}
          />
        </AdminLabeledField>

        <Box sx={{ gridColumn: '1 / -1' }}>
          <AdminLabeledField label="Interest Rate Basis">
            <RadioOptions
              value={callReport.proposalInterestRateBasis}
              options={PROPOSAL_INTEREST_RATE_BASIS_OPTIONS}
              onChange={(value) => setCallReport({ proposalInterestRateBasis: value as typeof callReport.proposalInterestRateBasis })}
            />
          </AdminLabeledField>
        </Box>
        <Box sx={{ gridColumn: '1 / -1' }}>
          <AdminLabeledField label="Computation Type">
            <RadioOptions
              value={callReport.proposalComputationType}
              options={PROPOSAL_COMPUTATION_TYPE_OPTIONS}
              onChange={(value) => setCallReport({ proposalComputationType: value as typeof callReport.proposalComputationType })}
            />
          </AdminLabeledField>
        </Box>

        <AdminLabeledField label="Estimated Monthly Amortization">
          <TextField
            fullWidth
            value={amortization || callReport.estimatedMonthlyAmortization}
            placeholder="Computed from the amount, rate, term and computation type"
            InputProps={{ ...peso, readOnly: true }}
            sx={fieldSx}
          />
        </AdminLabeledField>
        <AdminLabeledField label="Maturity Value">
          <TextField
            fullWidth
            value={figures ? figures.maturity.toFixed(2) : ''}
            placeholder="Computed"
            InputProps={{ ...peso, readOnly: true }}
            sx={fieldSx}
          />
        </AdminLabeledField>
      </Box>
    </Box>
  );
}
