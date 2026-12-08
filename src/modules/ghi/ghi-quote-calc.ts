import {
  benefitAnswerText,
  benefitAsked,
  GHI_NO_BUFFER_LABELS,
  hasNoBuffer,
  type GhiBenefit,
  type GhiNoBufferReason,
  GHI_COVERAGE_TYPE_LABELS,
  GHI_WAIVERS,
  GHI_WAIVER_LABELS,
  formatIndianNumber,
  ghiQuoteOptions,
  type GhiComparison,
  type GhiQuoteOptionPremium,
  type GhiDeviation,
  type GhiQuoteTermsInput,
  type GhiRequirementsInput,
  type GhiWaiver,
} from '../../shared/index.ts';
import { Decimal, ROUND_HALF_UP, moneyString } from '../../lib/decimal.ts';

// GHI premiums and the comparison of each quote with the RFQ (G6), pure so they can be tested on
// their own. GST is worked out on the base premium at the case's rate and rounded half up to the
// paisa, as on Property quotes; the total is base + GST.

export interface Premium {
  basePremium: string;
  gst: string;
  totalPremium: string;
}

export function premiumOf(basePremium: string, gstRatePercent: string): Premium {
  const base = new Decimal(basePremium);
  const gst = base.times(gstRatePercent).dividedBy(100).toDecimalPlaces(2, ROUND_HALF_UP);
  return {
    basePremium: moneyString(base),
    gst: moneyString(gst),
    totalPremium: moneyString(base.plus(gst)),
  };
}

export interface ComparedRow {
  key: string;
  label: string;
  requested: string;
  offered: string;
  kind: GhiComparison;
}

const NOT_STATED = 'Not stated';
const yesNo = (value: boolean | null) => (value === null ? NOT_STATED : value ? 'Yes' : 'No');
const rupees = (value: string | null) =>
  value === null ? NOT_STATED : `₹${formatIndianNumber(value, 0)}`;
/** The buffer asked for: the amount, or why there is none (not applicable, not covered, not opted). */
export function corporateBufferAsked(buffer: {
  amount: string | null;
  noBuffer?: GhiNoBufferReason | null;
}): string {
  if (!hasNoBuffer(buffer.amount)) return rupees(buffer.amount);
  return buffer.noBuffer ? GHI_NO_BUFFER_LABELS[buffer.noBuffer] : rupees(buffer.amount);
}
const percent = (value: string | null) =>
  value === null ? NOT_STATED : `${new Decimal(value).toFixed()}%`;

/** A yes/no term: asking for it and being refused is a deviation; more than asked is better. */
function compareYesNo(requested: boolean | null, offered: boolean | null): GhiComparison {
  if (requested === null) return 'NOT_ASKED';
  if (offered === null) return 'MISSING';
  if (requested === offered) return 'MATCH';
  return requested ? 'DEVIATION' : 'BETTER';
}

/** An amount where more is better for the insured (a limit, a buffer). */
function compareAtLeast(requested: string | null, offered: string | null): GhiComparison {
  if (requested === null) return 'NOT_ASKED';
  if (offered === null) return 'MISSING';
  const order = new Decimal(offered).comparedTo(requested);
  return order === 0 ? 'MATCH' : order > 0 ? 'BETTER' : 'DEVIATION';
}

/** An amount where less is better for the insured (a co-payment, a waiting period). */
function compareAtMost(requested: string | null, offered: string | null): GhiComparison {
  if (requested === null) return 'NOT_ASKED';
  if (offered === null) return 'MISSING';
  const order = new Decimal(offered).comparedTo(requested);
  return order === 0 ? 'MATCH' : order < 0 ? 'BETTER' : 'DEVIATION';
}

type RoomRent = GhiRequirementsInput['roomRent'];

function roomRentText(roomRent: RoomRent): string {
  switch (roomRent.kind) {
    case null:
      return NOT_STATED;
    case 'NO_LIMIT':
      return 'No capping';
    case 'PERCENT_OF_SI':
      return `Normal ${percent(roomRent.normal)} of SI, ICU ${percent(roomRent.icu)} of SI`;
    case 'FIXED_AMOUNT':
      return `Normal ${rupees(roomRent.normal)}/day, ICU ${rupees(roomRent.icu)}/day`;
  }
}

function compareRoomRent(requested: RoomRent, offered: RoomRent): GhiComparison {
  if (requested.kind === null) return 'NOT_ASKED';
  if (offered.kind === null) return 'MISSING';
  if (offered.kind === 'NO_LIMIT') return requested.kind === 'NO_LIMIT' ? 'MATCH' : 'BETTER';
  if (requested.kind === 'NO_LIMIT' || requested.kind !== offered.kind) return 'DEVIATION';
  const parts = (['normal', 'icu'] as const).map((key) =>
    compareAtLeast(requested[key], offered[key]),
  );
  if (parts.includes('DEVIATION')) return 'DEVIATION';
  if (parts.includes('MISSING')) return 'MISSING';
  return parts.includes('BETTER') ? 'BETTER' : 'MATCH';
}

/** The waiting period that each waiver removes, and its unit. */
const WAITING_FOR_WAIVER: Partial<
  Record<GhiWaiver, { key: keyof GhiQuoteTermsInput['waitingPeriods']; unit: string }>
> = {
  initialWaitingPeriod: { key: 'initialDays', unit: 'days' },
  twoYearExclusions: { key: 'specificDiseasesMonths', unit: 'months' },
  preExistingWaitingPeriod: { key: 'preExistingMonths', unit: 'months' },
};

/** Every compared term, in the QCR's order, with what was asked and what is offered. */
export function compareTerms(
  requested: GhiRequirementsInput,
  offered: GhiQuoteTermsInput,
  /** Whether the cover includes parents (design D6); the Data Sheet's family definition when left out. */
  parentsCovered: boolean = requested.familyDefinition.parents !== 'NONE',
): ComparedRow[] {
  const rows: ComparedRow[] = [];
  // A standard benefit removed from the case is not asked, so it is not compared either.
  const removed = new Set(requested.removedBenefits ?? []);
  const benefitOf = (key: string): GhiBenefit | null => {
    if (key.startsWith('maternity.')) {
      const field = key.slice('maternity.'.length);
      return field === 'newbornCovered' || field === 'nineMonthWaiver' ? field : 'maternity';
    }
    if (key === 'preExistingDiseases') return 'preExistingDiseases';
    if (key.startsWith('waivers.')) return key.slice('waivers.'.length) as GhiBenefit;
    return null;
  };
  const add = (key: string, label: string, asked: string, given: string, kind: GhiComparison) => {
    const benefit = benefitOf(key);
    if (benefit !== null && removed.has(benefit)) return;
    rows.push({ key, label, requested: asked, offered: given, kind });
  };

  add(
    'coverageType',
    'Coverage',
    requested.coverageType ? GHI_COVERAGE_TYPE_LABELS[requested.coverageType] : NOT_STATED,
    offered.coverageType ? GHI_COVERAGE_TYPE_LABELS[offered.coverageType] : NOT_STATED,
    requested.coverageType === null
      ? 'NOT_ASKED'
      : offered.coverageType === null
        ? 'MISSING'
        : requested.coverageType === offered.coverageType
          ? 'MATCH'
          : 'DEVIATION',
  );
  add(
    'roomRent',
    'Room rent',
    roomRentText(requested.roomRent),
    roomRentText(offered.roomRent),
    compareRoomRent(requested.roomRent, offered.roomRent),
  );
  const maternity = requested.maternity;
  add(
    'maternity.covered',
    'Maternity',
    benefitAnswerText(maternity.covered),
    yesNo(offered.maternity.covered),
    compareYesNo(benefitAsked(maternity.covered), offered.maternity.covered),
  );
  const maternityAsked = benefitAsked(maternity.covered) === true;
  for (const [key, label] of [
    ['normalLimit', 'Maternity limit: normal delivery'],
    ['cesareanLimit', 'Maternity limit: caesarean'],
  ] as const) {
    // No maternity cover at all leaves every requested limit unmet, not merely unstated.
    const refused = offered.maternity.covered === false;
    add(
      `maternity.${key}`,
      label,
      maternityAsked ? rupees(maternity[key]) : NOT_STATED,
      refused ? 'Not covered' : rupees(offered.maternity[key]),
      !maternityAsked || maternity[key] === null
        ? 'NOT_ASKED'
        : refused
          ? 'DEVIATION'
          : compareAtLeast(maternity[key], offered.maternity[key]),
    );
  }
  add(
    'maternity.newbornCovered',
    'New-born baby covered from day 1',
    benefitAnswerText(maternity.newbornCovered),
    yesNo(offered.maternity.newbornCovered),
    compareYesNo(benefitAsked(maternity.newbornCovered), offered.maternity.newbornCovered),
  );
  add(
    'maternity.nineMonthWaiver',
    '9-month maternity waiting period waived',
    benefitAnswerText(maternity.nineMonthWaiver),
    yesNo(offered.maternity.nineMonthWaiver),
    compareYesNo(benefitAsked(maternity.nineMonthWaiver), offered.maternity.nineMonthWaiver),
  );
  add(
    'preExistingDiseases',
    'Pre-existing diseases covered',
    benefitAnswerText(requested.preExistingDiseases.covered),
    yesNo(offered.preExistingCovered),
    compareYesNo(benefitAsked(requested.preExistingDiseases.covered), offered.preExistingCovered),
  );
  // No co-payment row when the cover does not take parents.
  if (parentsCovered) {
    add(
      'parentsCoPayPercent',
      'Co-payment for parents',
      percent(requested.parentsCoPayPercent),
      percent(offered.parentsCoPayPercent),
      compareAtMost(requested.parentsCoPayPercent, offered.parentsCoPayPercent),
    );
  }
  for (const waiver of GHI_WAIVERS) {
    add(
      `waivers.${waiver}`,
      GHI_WAIVER_LABELS[waiver],
      benefitAnswerText(requested.waivers[waiver]),
      yesNo(offered.waivers[waiver]),
      compareYesNo(benefitAsked(requested.waivers[waiver]), offered.waivers[waiver]),
    );
    const waiting = WAITING_FOR_WAIVER[waiver];
    if (waiting) {
      const days = offered.waitingPeriods[waiting.key];
      const given = days === null ? NOT_STATED : `${days} ${waiting.unit}`;
      const waived = benefitAsked(requested.waivers[waiver]) === true;
      add(
        `waitingPeriods.${waiting.key}`,
        `Waiting period (${waiting.unit}): ${GHI_WAIVER_LABELS[waiver].replace(/ waived$/, '').toLowerCase()}`,
        waived ? `0 ${waiting.unit}` : NOT_STATED,
        given,
        waived ? compareAtMost('0', days === null ? null : String(days)) : 'NOT_ASKED',
      );
    }
  }
  const maternityWaiting = offered.waitingPeriods.maternityMonths;
  add(
    'waitingPeriods.maternityMonths',
    'Waiting period (months): maternity',
    benefitAsked(maternity.nineMonthWaiver) === true ? '0 months' : NOT_STATED,
    maternityWaiting === null ? NOT_STATED : `${maternityWaiting} months`,
    benefitAsked(maternity.nineMonthWaiver) === true
      ? compareAtMost('0', maternityWaiting === null ? null : String(maternityWaiting))
      : 'NOT_ASKED',
  );
  add(
    'corporateBuffer',
    'Corporate buffer',
    corporateBufferAsked(requested.corporateBuffer),
    rupees(offered.corporateBufferAmount),
    hasNoBuffer(requested.corporateBuffer.amount)
      ? 'NOT_ASKED'
      : compareAtLeast(requested.corporateBuffer.amount, offered.corporateBufferAmount),
  );
  return rows;
}

/** A quote's deviations from the RFQ and the information it leaves out. */
export function deviationsOf(
  requested: GhiRequirementsInput,
  offered: GhiQuoteTermsInput,
  parentsCovered?: boolean,
): GhiDeviation[] {
  return compareTerms(requested, offered, parentsCovered).flatMap((row) =>
    row.kind === 'DEVIATION' || row.kind === 'MISSING'
      ? [
          {
            field: row.key,
            label: row.label,
            requested: row.requested,
            offered: row.offered === NOT_STATED ? null : row.offered,
            kind: row.kind,
          },
        ]
      : [],
  );
}

/** Indexes of the lowest total among the totals given (all of them on a tie). */
export function lowestTotals(totals: readonly string[]): Set<number> {
  if (totals.length === 0) return new Set();
  let lowest = new Decimal(totals[0]!);
  for (const total of totals) if (new Decimal(total).lessThan(lowest)) lowest = new Decimal(total);
  return new Set(
    totals.flatMap((total, index) => (new Decimal(total).equals(lowest) ? [index] : [])),
  );
}

/**
 * A quote's premium for each option of the case (alteration 3/11/2026): Option 1 is the quote's
 * own premium, Options 2–4 those quoted for the Data Sheet's other sums insured (null where the
 * insurer did not quote one). Final agreed terms carry one premium, for the option chosen.
 */
export function quoteOptionPremiums(
  quote: {
    basePremium: { toString(): string } | null;
    gst: { toString(): string } | null;
    totalPremium: { toString(): string } | null;
    optionPremiums?: ReadonlyArray<Premium | null> | undefined;
  },
  requirements: { quoteOptions?: readonly { sumInsured: string }[] | undefined },
): GhiQuoteOptionPremium[] {
  const money = (value: { toString(): string } | null) =>
    value === null ? null : new Decimal(value.toString()).toFixed(2);
  return ghiQuoteOptions(requirements).map((info) => {
    if (info.option === 1) {
      return {
        ...info,
        basePremium: money(quote.basePremium),
        gst: money(quote.gst),
        totalPremium: money(quote.totalPremium),
      };
    }
    const premium = quote.optionPremiums?.[info.option - 2] ?? null;
    return {
      ...info,
      basePremium: premium?.basePremium ?? null,
      gst: premium?.gst ?? null,
      totalPremium: premium?.totalPremium ?? null,
    };
  });
}

/**
 * Final agreed terms' premium for each option of the case, as recorded; none for finals recorded
 * before each option's premium was kept.
 */
export function finalOptionPremiums(
  quote: { finalOptions?: ReadonlyArray<Premium | null> | undefined },
  requirements: { quoteOptions?: readonly { sumInsured: string }[] | undefined },
): GhiQuoteOptionPremium[] {
  if (!quote.finalOptions) return [];
  return ghiQuoteOptions(requirements).map((info) => {
    const premium = quote.finalOptions?.[info.option - 1] ?? null;
    return {
      ...info,
      basePremium: premium?.basePremium ?? null,
      gst: premium?.gst ?? null,
      totalPremium: premium?.totalPremium ?? null,
    };
  });
}

/** For each option, the indexes of the quotes with its lowest total (among those that quoted it). */
export function lowestByOption(premiums: ReturnType<typeof quoteOptionPremiums>[]): Set<number>[] {
  const count = premiums[0]?.length ?? 0;
  return Array.from({ length: count }, (_, option) => {
    const priced = premiums.flatMap((list, index) => {
      const total = list[option]?.totalPremium ?? null;
      return total === null ? [] : [{ index, total }];
    });
    const lowest = lowestTotals(priced.map((item) => item.total));
    return new Set([...lowest].map((at) => priced[at]!.index));
  });
}
