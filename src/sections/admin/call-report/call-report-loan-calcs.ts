// Proposed Loan Package figures: the Estimated Monthly Amortization and the
// Maturity Value, from the amount, rate (+ basis), term and computation type.
// Diminishing balance matches the staging app; the other types use the
// standard formulas below.

export type LoanPackageInput = {
  amount: string;
  rate: string;
  basis: string;
  months: string;
  type: string;
};

const number = (raw: string) => {
  const value = Number(String(raw ?? '').replace(/,/g, ''));
  return raw !== '' && Number.isFinite(value) ? value : null;
};

export function computeLoanPackage({ amount, rate, basis, months, type }: LoanPackageInput) {
  const principal = number(amount);
  const ratePct = number(rate);
  const term = number(months);
  if (!principal || principal <= 0 || ratePct == null || ratePct < 0 || !term || term <= 0) return null;
  if (basis !== 'monthly' && basis !== 'annual') return null;
  // Monthly rate as a fraction; an annual rate is spread over 12 months.
  const r = basis === 'annual' ? ratePct / 100 / 12 : ratePct / 100;

  switch (type) {
    case 'diminishing-balance': {
      const amortization = r === 0 ? principal / term : (principal * r) / (1 - (1 + r) ** -term);
      return { amortization, maturity: amortization * term };
    }
    case 'add-on': {
      const interest = principal * r * term;
      return { amortization: (principal + interest) / term, maturity: principal + interest };
    }
    // Interest deducted upfront from the proceeds; the principal is repaid.
    case 'discounted':
      return { amortization: principal / term, maturity: principal };
    // Interest-only payments; the principal falls due at maturity.
    case 'balloon':
      return { amortization: principal * r, maturity: principal * r * term + principal };
    default:
      return null;
  }
}
