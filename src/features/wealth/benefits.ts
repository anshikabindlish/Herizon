/**
 * "Money you might be missing": HAND-CURATED list. The app never decides eligibility;
 * it only points to official sources. Everything marked TODO-VERIFY must be checked on
 * canada.ca / ontario.ca before the demo, then set verifiedDate (YYYY-MM-DD) and verified: true.
 */

export type BenefitStatus = 'possiblyEligible' | 'receiving';

export interface Benefit {
  id: string;
  name: string;
  status: BenefitStatus;
  /** Short plain-language description. TODO-VERIFY until checked against the official page. */
  whatItIs: string;
  howToApply: string;
  officialUrl: string;
  /** Who runs it, shown as the source. */
  source: 'canada.ca' | 'ontario.ca';
  /** null until a teammate has checked it; UI then shows "verified [date]". */
  verifiedDate: string | null;
  verified: boolean;
}

export const BENEFITS: Benefit[] = [
  {
    id: 'canada-training-credit',
    name: 'Canada Training Credit',
    status: 'possiblyEligible',
    whatItIs:
      'TODO-VERIFY: A refundable tax credit that can cover part of eligible tuition and training fees, based on a credit balance built up in years you filed taxes.',
    howToApply:
      'TODO-VERIFY: Check your training credit limit on your Notice of Assessment or CRA My Account, then claim it on your tax return for the year you paid the fees.',
    officialUrl: 'https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-training-credit.html',
    source: 'canada.ca',
    verifiedDate: null,
    verified: false,
  },
  {
    id: 'cpp-child-rearing-provision',
    name: 'CPP child-rearing provision',
    status: 'possiblyEligible',
    whatItIs:
      'TODO-VERIFY: Can leave out years of low or no earnings spent caring for young children when your Canada Pension Plan benefit is calculated, so the break does not lower it.',
    howToApply:
      'TODO-VERIFY: Requested when you apply for CPP benefits, through My Service Canada Account or the CPP application form.',
    officialUrl: 'https://www.canada.ca/en/services/benefits/publicpensions/cpp/child-rearing-provision.html',
    source: 'canada.ca',
    verifiedDate: null,
    verified: false,
  },
  {
    id: 'ontario-child-care-fee-reduction',
    name: "Ontario's child care fee reduction",
    status: 'possiblyEligible',
    whatItIs:
      'TODO-VERIFY: Reduced fees for eligible children at licensed child care centres and home child care agencies taking part in the Canada-wide early learning and child care system.',
    howToApply:
      'TODO-VERIFY: Ask your licensed child care provider whether they participate; the reduction is applied by the provider.',
    officialUrl: 'https://www.ontario.ca/page/child-care-fee-reduction',
    source: 'ontario.ca',
    verifiedDate: null,
    verified: false,
  },
  {
    id: 'canada-child-benefit',
    name: 'Canada Child Benefit',
    status: 'receiving',
    whatItIs:
      'TODO-VERIFY: A tax-free monthly payment for families with children under 18. It is income-tested, so it gets smaller as family income rises: plan for this when you return.',
    howToApply:
      'TODO-VERIFY: Already receiving. Keep filing taxes every year (both partners, if applicable) so payments continue and are recalculated.',
    officialUrl: 'https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit-overview.html',
    source: 'canada.ca',
    verifiedDate: null,
    verified: false,
  },
];

export function benefitsByStatus(status: BenefitStatus): Benefit[] {
  return BENEFITS.filter((b) => b.status === status);
}
