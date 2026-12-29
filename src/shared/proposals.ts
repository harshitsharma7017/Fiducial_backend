import { z } from 'zod';
import { ADDON_LISTS } from './addon-lists.ts';
import { OccupancyRefSchema } from './clients.ts';
import {
  CursorSchema,
  IsoDateTimeSchema,
  LimitSchema,
  ObjectIdSchema,
  blankAsNull,
  paginatedSchema,
} from './common.ts';
import { AddressSchema } from './contacts.ts';
import { EqZoneSchema } from './masters.ts';
import { DEFAULT_PRINT_OPTIONS, PrintOptionsSchema } from './print-options.ts';

// New-business proposals, from creation to the RFQ (milestones M2 and M3 in part). Renewals are
// not served by this API yet. Typed amounts are whole rupees as digit strings; areas and rates per
// square foot are decimal strings. A building priced as area × rate is kept exact (it can carry
// paise, as in Excel), and so are the totals that include it; screens and the RFQ show them to the
// rupee, as the client's sheets do.

/** New business, the renewal of an existing policy, or a roll over (handled as a renewal). */
export const PROPOSAL_TYPES = ['NEW', 'EXISTING', 'ROLLOVER'] as const;
export const ProposalTypeSchema = z.enum(PROPOSAL_TYPES);
export type ProposalType = z.infer<typeof ProposalTypeSchema>;

/**
 * The 9 stages of every case, in order. Draft, Data Sheet and RFQ Sent follow from the work
 * itself; the later ones are moved to by the team, one at a time; a case can be closed (lost or
 * not renewed) at any stage before Placed.
 */
export const PROPOSAL_STAGES = [
  'DRAFT',
  'DATA_SHEET',
  'RFQ_SENT',
  'QUOTES_RECEIVED',
  'QCR',
  'CLIENT_APPROVAL',
  'PLACEMENT_SLIP',
  'PLACED',
  'CLOSED',
] as const;
export const ProposalStageSchema = z.enum(PROPOSAL_STAGES);
export type ProposalStage = z.infer<typeof ProposalStageSchema>;
export const PROPOSAL_STAGE_LABELS: Record<ProposalStage, string> = {
  DRAFT: 'Draft',
  DATA_SHEET: 'Data Sheet',
  RFQ_SENT: 'RFQ Sent',
  QUOTES_RECEIVED: 'Quotes Received',
  QCR: 'QCR',
  CLIENT_APPROVAL: 'Client Approval',
  PLACEMENT_SLIP: 'Placement Slip',
  PLACED: 'Placed',
  CLOSED: 'Closed',
};
/** The stages that follow from the Data Sheet and the RFQ; the rest are set by the team. */
export const AUTOMATIC_STAGES: readonly ProposalStage[] = ['DRAFT', 'DATA_SHEET', 'RFQ_SENT'];

/** The Fire lines of the RFQ schedule, in its order, with the client's wording. */
export const FIRE_GROUPS = [
  'BUILDING',
  'FFF',
  'OFFICE_EQUIPMENT',
  'ELECTRICAL',
  'PLANT_MACHINERY',
  'STOCKS',
  'OTHER',
] as const;
export type FireGroup = (typeof FIRE_GROUPS)[number];
export const FIRE_GROUP_LABELS: Record<FireGroup, string> = {
  BUILDING:
    'All Building & all type of civil structures Including Plinth & Foundation, Compound wall and False ceiling',
  // D2: Interiors are part of this line.
  FFF: 'Furniture, Fixtures and Fittings & Interiors',
  OFFICE_EQUIPMENT:
    'Office equipments and all communication systems like computer systems, computer peripherals, telephones, etc.',
  ELECTRICAL:
    'Entire power & Electrical Installations with all its accessories such as sub systems, cables, panels, etc.',
  PLANT_MACHINERY: 'All types of Plant and Machinery and all its accessories',
  STOCKS: 'All types of stock pertaining to insured business',
  OTHER: 'Any other items specifically not mentioned in the above',
};

/**
 * The Data Sheet's "Fire & Burglary" items per location, numbered and worded as in the client's
 * Data Sheet: 7 items, with sub-items under 1 (buildings), 5 (plant and machinery) and 6 (stock).
 * Buildings are measured: their sum insured is area × rate, as in the sheet's Sq. Feet and
 * Rate / sq ft columns.
 */
export const FIRE_ITEMS = [
  // D1: Building 1 / Building 2 are no longer fixed items. Buildings are a dynamic list on each
  // location (see BuildingInputSchema / location.buildings), all in the BUILDING group. The other
  // building civil-structure sub-items stay fixed below.
  { key: 'COMPOUND_WALL', group: 'BUILDING', number: '1a', label: 'Compound wall', measured: true },
  { key: 'FALSE_CEILING', group: 'BUILDING', number: '1b', label: 'False ceiling', measured: true },
  {
    key: 'PLINTH_FOUNDATION',
    group: 'BUILDING',
    number: '1c',
    label: 'Plinth & Foundation',
    measured: true,
  },
  // D2: Furniture, Fixtures and Fittings and Interiors are one item with one sum insured. Cases
  // saved with a separate INTERIOR item load with it added to this one (proposals.mapper).
  {
    key: 'FFF',
    group: 'FFF',
    number: '2',
    label: 'Furniture, Fixtures and Fittings & Interiors',
    measured: false,
  },
  {
    key: 'OFFICE_EQUIPMENT',
    group: 'OFFICE_EQUIPMENT',
    number: '3',
    label:
      'Office equipments and all communication systems like computer systems, computer peripherals, Air conditioner, EPBX and allied Items',
    measured: false,
  },
  {
    key: 'ELECTRICAL',
    group: 'ELECTRICAL',
    number: '4',
    label:
      'Entire power & Electrical Installations with all its accessories such as sub systems, UPS, cables and all electrical/ Light fittings other than specifically insured',
    measured: false,
  },
  {
    key: 'GENSET',
    group: 'PLANT_MACHINERY',
    number: '5a',
    label: 'Genset and all its accessories',
    measured: false,
  },
  {
    key: 'COMPRESSOR',
    group: 'PLANT_MACHINERY',
    number: '5b',
    label: 'Compressor and all its accessories',
    measured: false,
  },
  {
    key: 'TRANSFORMER',
    group: 'PLANT_MACHINERY',
    number: '5c',
    label: 'Transformer and all its accessories',
    measured: false,
  },
  {
    key: 'OTHER_MACHINERY',
    group: 'PLANT_MACHINERY',
    number: '5d',
    label: 'All other machineries and all its accessories',
    measured: false,
  },
  {
    key: 'STOCKS',
    group: 'STOCKS',
    number: '6',
    label: 'All types of stock pertaining to insured business',
    measured: false,
  },
  {
    key: 'STOCKS_THIRD_PARTY',
    group: 'STOCKS',
    number: '6a',
    label: 'Any other stocks kept at third party job work location',
    measured: false,
  },
  {
    key: 'OTHER',
    group: 'OTHER',
    number: '7',
    label: 'Any other items specifically not mentioned in the above',
    measured: false,
  },
] as const satisfies readonly {
  key: string;
  group: FireGroup;
  number: string;
  label: string;
  measured: boolean;
}[];

/** The Data Sheet's heading rows for items 1 and 5, whose sum insured is that of their sub-items. */
export const FIRE_ITEM_HEADINGS: Partial<Record<FireGroup, { number: string; label: string }>> = {
  BUILDING: {
    number: '1',
    label:
      'All Building & all type of civil structures Including Plinth & Foundation, Compound wall, False Ceiling and all Allied Building',
  },
  PLANT_MACHINERY: {
    number: '5',
    label: 'All types of Plant and Machinery and all its accessories',
  },
};

/** The Data Sheet's wording of the two fields after the Fire total (D-7). */
export const HYPOTHECATION_LABEL = 'Hypothecation if any - Please specify';
export const OPEN_STOCK_LABEL = 'Stock kept at open space if any - Please Specify';

/**
 * Fire items added on the case after item 7, each with its own description (client review, 28 Dec
 * 2026): a line of the Fire schedule in every option, with its sum insured at each location.
 */
export const MAX_FIRE_EXTRAS = 20;
/** The number of the first item added: they follow the Data Sheet's 7. */
export const FIRST_FIRE_EXTRA_NUMBER = FIRE_GROUPS.length + 1;

export type FireItemKey = (typeof FIRE_ITEMS)[number]['key'];
export const FIRE_ITEM_KEYS = FIRE_ITEMS.map((item) => item.key) as [FireItemKey, ...FireItemKey[]];

/** The coverage sections other than Fire, captured by sum insured in this round. */
export const OTHER_SECTIONS = [
  'BURGLARY',
  'FIRE_FLOATER',
  'BURGLARY_FLOATER',
  'FIRE_LOSS_OF_PROFIT',
  'MACHINERY_LOSS_OF_PROFIT',
  'MONEY',
  'FIDELITY_GUARANTEE',
  'PLATE_GLASS',
  'NEON_GLOW_SIGN',
  'ALL_RISK',
  'EEI',
  'MECHANICAL_BREAKDOWN',
  'BOILER_PRESSURE_PLANT',
  'PUBLIC_LIABILITY',
] as const;
export type OtherSection = (typeof OTHER_SECTIONS)[number];
export const OTHER_SECTION_LABELS: Record<OtherSection, string> = {
  BURGLARY: 'Burglary',
  FIRE_FLOATER: 'Fire Floater',
  BURGLARY_FLOATER: 'Burglary Floater',
  FIRE_LOSS_OF_PROFIT: 'Fire Loss of Profit (FLOP)',
  MACHINERY_LOSS_OF_PROFIT: 'Machinery Loss of Profits (MLOP)',
  MONEY: 'Money',
  FIDELITY_GUARANTEE: 'Fidelity Guarantee',
  PLATE_GLASS: 'Plate Glass',
  NEON_GLOW_SIGN: 'Neon / Glow Sign',
  ALL_RISK: 'All Risk',
  EEI: 'EEI',
  MECHANICAL_BREAKDOWN: 'Mechanical Breakdown',
  BOILER_PRESSURE_PLANT: 'Boiler and Pressure Plant',
  PUBLIC_LIABILITY: 'Public Liability',
};

/**
 * The lines the client's Data Sheet asks for under some sections (D-4), worded as the sheet.
 * All are numbers: rupee amounts, or a count. FLOP's only line is its sum insured.
 */
export const SECTION_LINES = {
  FIRE_LOSS_OF_PROFIT: [{ key: 'annualGrossProfit', label: 'Annual Gross Profit', kind: 'rupees' }],
  MACHINERY_LOSS_OF_PROFIT: [
    { key: 'annualGrossProfit', label: 'Annual Gross Profit', kind: 'rupees' },
  ],
  MONEY: [
    { key: 'cashInSafe', label: 'Cash in safe / counter', kind: 'rupees' },
    {
      key: 'cashInTransitSingle',
      label: 'Cash in transit - Single carrying limit',
      kind: 'rupees',
    },
    {
      key: 'cashInTransitAnnual',
      label: 'Cash in transit - Annual carrying limit',
      kind: 'rupees',
    },
  ],
  FIDELITY_GUARANTEE: [
    { key: 'employees', label: 'No of Employees', kind: 'count' },
    { key: 'limitPerEmployee', label: 'Limit of liability per Employee', kind: 'rupees' },
    { key: 'limitPerPeriod', label: 'Limit of liability per policy period', kind: 'rupees' },
  ],
  PUBLIC_LIABILITY: [
    { key: 'anyOneAccident', label: 'Any One Accident Limit', kind: 'rupees' },
    { key: 'aggregateLimit', label: 'Aggregate Limit Per Policy Period', kind: 'rupees' },
  ],
} as const satisfies Partial<
  Record<OtherSection, readonly { key: string; label: string; kind: 'rupees' | 'count' }[]>
>;
export type SectionWithLines = keyof typeof SECTION_LINES;
export const SECTION_LINE_KEYS = Object.values(SECTION_LINES).flatMap((lines) =>
  lines.map((line) => line.key),
) as [string, ...string[]];
/**
 * The lines a section's sum insured is made of, added up, once any is entered: FLOP its annual
 * gross profit; Money the cash in safe and the single carrying limit (the most lost at once);
 * Fidelity the limit per policy period; Public Liability the aggregate limit.
 */
export const SUM_INSURED_LINES: Partial<Record<OtherSection, readonly string[]>> = {
  FIRE_LOSS_OF_PROFIT: ['annualGrossProfit'],
  MACHINERY_LOSS_OF_PROFIT: ['annualGrossProfit'],
  MONEY: ['cashInSafe', 'cashInTransitSingle'],
  FIDELITY_GUARANTEE: ['limitPerPeriod'],
  PUBLIC_LIABILITY: ['aggregateLimit'],
};
/**
 * The sections whose sum insured is one line on its own: that line's Existing and Option 2 are
 * the section's own. With several lines (Money) each keeps its columns, and Option 2 adds up too.
 */
export const SUM_INSURED_LINE: Partial<Record<OtherSection, string>> = Object.fromEntries(
  Object.entries(SUM_INSURED_LINES).flatMap(([code, keys]) =>
    keys.length === 1 ? [[code, keys[0]]] : [],
  ),
);
/** How a sum insured taken from the lines is described next to it. */
export const SUM_INSURED_FROM: Partial<Record<OtherSection, string>> = {
  FIRE_LOSS_OF_PROFIT: 'Annual Gross Profit',
  MACHINERY_LOSS_OF_PROFIT: 'Annual Gross Profit',
  MONEY: 'Cash in safe + single carrying limit',
  FIDELITY_GUARANTEE: 'Limit per policy period',
  PUBLIC_LIABILITY: 'Aggregate limit',
};

/** The annexure grids (D-5), with the client's Annexure sheet columns. Sum Insured is always last. */
export const ANNEXURE_COLUMNS = {
  description: 'Description',
  quantity: 'No of Plate Glass',
  dimensions: 'Dimension (L x B x H)',
  makeModel: 'Make & Model',
  serialNo: 'Serial No',
  year: 'Year of Make / Purchase',
} as const;
export type AnnexureColumn = keyof typeof ANNEXURE_COLUMNS;
const EQUIPMENT_COLUMNS = ['description', 'makeModel', 'serialNo', 'year'] as const;
export const ANNEXURE_SECTIONS = {
  PLATE_GLASS: {
    title: 'Plate Glass',
    columns: ['description', 'quantity', 'dimensions'],
    quantityLabel: 'No of Plate Glass',
  },
  NEON_GLOW_SIGN: {
    title: 'Neon / Glow Sign',
    columns: ['description', 'quantity', 'dimensions'],
    quantityLabel: 'No of Sign Board',
  },
  ALL_RISK: {
    title: 'All Risk (for mobile phones & laptops)',
    columns: EQUIPMENT_COLUMNS,
    quantityLabel: null,
  },
  EEI: {
    title: 'Electronic Equipment Insurance (EEI) (for electronic based equipments)',
    columns: EQUIPMENT_COLUMNS,
    quantityLabel: null,
  },
  MECHANICAL_BREAKDOWN: {
    title: 'Mechanical Breakdown (MBD) (for electrical / mechanical based equipments)',
    columns: EQUIPMENT_COLUMNS,
    quantityLabel: null,
  },
  BOILER_PRESSURE_PLANT: {
    title: 'Boiler & Pressure Plant Insurance',
    columns: EQUIPMENT_COLUMNS,
    quantityLabel: null,
  },
} as const satisfies Partial<
  Record<
    OtherSection,
    { title: string; columns: readonly AnnexureColumn[]; quantityLabel: string | null }
  >
>;
export type AnnexureSection = keyof typeof ANNEXURE_SECTIONS;
export const MAX_ANNEXURE_ROWS = 200;

export function isAnnexureSection(code: string): code is AnnexureSection {
  return code in ANNEXURE_SECTIONS;
}

/** The label of an annexure column in a section (the count column differs by section). */
export function annexureColumnLabel(code: AnnexureSection, column: AnnexureColumn): string {
  return column === 'quantity'
    ? (ANNEXURE_SECTIONS[code].quantityLabel ?? ANNEXURE_COLUMNS.quantity)
    : ANNEXURE_COLUMNS[column];
}

/**
 * The basis of a Burglary sum insured (C-3), as in the RFQ schedule's optional rows: the full
 * value, or a first loss of 25, 50 or 75% of it.
 */
export const BURGLARY_BASES = ['FULL', 'FIRST_LOSS_25', 'FIRST_LOSS_50', 'FIRST_LOSS_75'] as const;
export type BurglaryBasis = (typeof BURGLARY_BASES)[number];
export const BURGLARY_BASIS_PERCENT: Record<BurglaryBasis, number> = {
  FULL: 100,
  FIRST_LOSS_25: 25,
  FIRST_LOSS_50: 50,
  FIRST_LOSS_75: 75,
};
export const BURGLARY_BASIS_LABELS: Record<BurglaryBasis, string> = {
  FULL: '100% of sum insured',
  FIRST_LOSS_25: '1st loss basis 25% of sum insured',
  FIRST_LOSS_50: '1st loss basis 50% of sum insured',
  FIRST_LOSS_75: '1st loss basis 75% of sum insured',
};
/** The sections with a basis. Burglary's sum insured is the Fire contents (all but buildings). */
export const BASIS_SECTIONS = [
  'BURGLARY',
  'BURGLARY_FLOATER',
] as const satisfies readonly OtherSection[];
export function hasBasis(code: string): code is (typeof BASIS_SECTIONS)[number] {
  return (BASIS_SECTIONS as readonly string[]).includes(code);
}

/**
 * The floater sections: stock insured across several places under one sum insured, all of one
 * occupancy. The places are typed, or uploaded as a list (client review, 28 Dec 2026).
 */
export const FLOATER_SECTIONS = [
  'FIRE_FLOATER',
  'BURGLARY_FLOATER',
] as const satisfies readonly OtherSection[];
export function isFloaterSection(code: string): code is (typeof FLOATER_SECTIONS)[number] {
  return (FLOATER_SECTIONS as readonly string[]).includes(code);
}
export const MAX_FLOATER_LOCATIONS = 500;
/** Up to this many places are typed; a longer list is easier uploaded. */
export const FLOATER_UPLOAD_FROM = 10;

/**
 * B5: whether a coverage section is shown in summaries, option lists and the generated documents
 * (RFQ, QCR, Placement Slip, exports). The one authoritative rule, used by every surface so they
 * agree: a section appears only when it is explicitly marked required (`included === true`). A
 * section that is not required is omitted entirely; nothing is inferred from a zero sum insured or
 * from missing quotes. Fire is always shown and is not one of these optional sections.
 *
 * Legacy records: `included` is a required boolean on every persisted section, so there is no
 * ambiguous "missing status" to resolve — a section that was never configured is simply absent
 * from the proposal and so is not shown as a priced row, which is the same outcome.
 */
export function isSectionShown(section: { included: boolean }): boolean {
  return section.included === true;
}

/** Fire's add-on covers on the RFQ until the coverage section master gives them. */
export const DEFAULT_FIRE_COVERS = [
  'Earthquake',
  'Storm, Tempest, Flood & Inundation',
  'Terrorism',
];

/** The RFQ's "risk details" per location. */
export const RISK_DETAIL_FIELDS = [
  { key: 'fireFighting', label: 'Fire fighting arrangement' },
  { key: 'buildingAge', label: 'Age of building' },
  { key: 'construction', label: 'Type of construction' },
  { key: 'electrical', label: 'Electrical installation at risk premises' },
  { key: 'claimExperience', label: 'Claim experience' },
  { key: 'watchAndWard', label: 'Watch and ward' },
  { key: 'workingHours', label: 'Working hours / shifts' },
  { key: 'stockComposition', label: 'Stock composition' },
  { key: 'basementExposure', label: 'Basement exposure towards contents' },
] as const;
export type RiskDetailKey = (typeof RISK_DETAIL_FIELDS)[number]['key'];

export const MAX_PROPOSAL_INSURERS = 5;

/**
 * Where an insurer on a case stands (E-4). Not sent until the RFQ goes; Reminded after a
 * reminder; Quoted, Declined or No response once the team records the answer. No response is
 * set by a user, never by the app.
 */
export const INSURER_STATUSES = [
  'NOT_SENT',
  'SENT',
  'REMINDED',
  'QUOTED',
  'DECLINED',
  'NO_RESPONSE',
] as const;
export const InsurerStatusSchema = z.enum(INSURER_STATUSES);
export type InsurerStatus = z.infer<typeof InsurerStatusSchema>;
export const INSURER_STATUS_LABELS: Record<InsurerStatus, string> = {
  NOT_SENT: 'Not sent',
  SENT: 'Sent',
  REMINDED: 'Reminded',
  QUOTED: 'Quoted',
  DECLINED: 'Declined',
  NO_RESPONSE: 'No response',
};

/** The answers a user records for an insurer that has the RFQ. */
export const RESPONSE_STATUSES = ['QUOTED', 'DECLINED', 'NO_RESPONSE'] as const;
export type ResponseStatus = (typeof RESPONSE_STATUSES)[number];

/** True once the RFQ has gone to the insurer, whatever it answered since. */
export function hasRfq(status: InsurerStatus): boolean {
  return status !== 'NOT_SENT';
}

/** Waiting for the insurer's answer: sent or reminded, nothing recorded yet. */
export function isAwaitingResponse(status: InsurerStatus): boolean {
  return status === 'SENT' || status === 'REMINDED';
}

const RESPONSES: readonly InsurerStatus[] = RESPONSE_STATUSES;

/**
 * The status changes allowed (requirement 7.2): a waiting insurer can be reminded or given an
 * answer; an answer can be corrected to another answer. An insurer's answer can be recorded
 * without the RFQ mailed from here (client review, 28 Dec 2026). Nothing goes back to Not sent.
 */
export function canMoveInsurer(from: InsurerStatus, to: InsurerStatus): boolean {
  if (from === 'NOT_SENT') return to === 'SENT' || RESPONSES.includes(to);
  if (isAwaitingResponse(from)) return to === 'REMINDED' || RESPONSES.includes(to);
  return RESPONSES.includes(to);
}

/** Still waiting after the quote due date (both YYYY-MM-DD, India time). */
export function isOverdue(
  insurer: { status: InsurerStatus; dueDate: string | null },
  todayIst: string,
): boolean {
  return (
    isAwaitingResponse(insurer.status) && insurer.dueDate !== null && insurer.dueDate < todayIst
  );
}
export const MAX_CLAIM_ROWS = 3;

/** Whole rupees; blank is no amount. */
export const WholeRupeesSchema = z
  .string()
  .trim()
  .regex(/^\d{1,13}$/, 'Enter whole rupees, digits only');
const OptionalRupees = blankAsNull(WholeRupeesSchema);
const Area = blankAsNull(
  z
    .string()
    .trim()
    .regex(/^\d{1,9}(\.\d{1,2})?$/, 'Enter the area in sq ft, up to 2 decimals'),
);
const OptionalText = (max: number) => blankAsNull(z.string().trim().max(max, 'This is too long'));

export const FireItemInputSchema = z.strictObject({
  key: z.enum(FIRE_ITEM_KEYS),
  sqFt: Area,
  ratePerSqFt: OptionalRupees,
  /** Typed amount. Blank on a measured item means area × rate. */
  amount: OptionalRupees,
});

/**
 * D1: a building on a location. The client's Data Sheet lists each building with its name or
 * number, area (Sq. Feet), rate (Rate / sq ft) and sum insured. Any number of buildings is
 * allowed (the old sheet fixed two). Every building sits in the Fire BUILDING line; its sum
 * insured is the typed amount, or area × rate (exact) when the amount is blank, like a measured
 * Fire item. A building with nothing filled in is dropped on save.
 */
export const MAX_BUILDINGS = 50;
export const BuildingInputSchema = z.strictObject({
  /** The building's name or number, as the client numbers them (Building 1, Shed A, …). */
  name: OptionalText(120),
  sqFt: Area,
  ratePerSqFt: OptionalRupees,
  /** Typed amount. Blank means area × rate. */
  amount: OptionalRupees,
});
export type BuildingInput = z.infer<typeof BuildingInputSchema>;

const RiskDetailsInputSchema = z.strictObject(
  Object.fromEntries(RISK_DETAIL_FIELDS.map((field) => [field.key, OptionalText(300)])) as Record<
    RiskDetailKey,
    ReturnType<typeof OptionalText>
  >,
);

/** One row of an annexure grid. Columns a section does not have are left blank. */
export const AnnexureRowInputSchema = z.strictObject({
  description: z.string().trim().min(1, 'Describe the item').max(300, 'This is too long'),
  quantity: blankAsNull(
    z
      .string()
      .trim()
      .regex(/^\d{1,6}$/, 'Enter a number'),
  ),
  dimensions: OptionalText(100),
  makeModel: OptionalText(200),
  serialNo: OptionalText(100),
  year: blankAsNull(
    z
      .string()
      .trim()
      .regex(/^(19|20)\d{2}$/, 'Enter the year, for example 2021'),
  ),
  sumInsured: WholeRupeesSchema,
});
export type AnnexureRowInput = z.infer<typeof AnnexureRowInputSchema>;

/** A section's add-on cover (C-6: earthquake, STFI, terrorism, floater...): asked for or not. */
export const CoverInputSchema = z.strictObject({
  name: z.string().trim().min(1, 'Name the cover').max(300, 'This is too long'),
  required: z.boolean(),
});
export type CoverInput = z.infer<typeof CoverInputSchema>;

/** An add-on cover chosen from the product's add-on lists (C-4). */
export const ChosenAddonSchema = z.strictObject({
  list: z.enum(ADDON_LISTS),
  name: z.string().trim().min(1, 'Name the add-on').max(300, 'This is too long'),
});
export type ChosenAddon = z.infer<typeof ChosenAddonSchema>;
export const MAX_CHOSEN_ADDONS = 400;

/** A client's favourite add-on covers (C-4), offered first on each of its cases. */
export const AddonFavouritesSchema = z.object({
  items: z.array(z.object({ list: z.enum(ADDON_LISTS), name: z.string() })),
  updatedAt: IsoDateTimeSchema.nullable(),
});
export type AddonFavourites = z.infer<typeof AddonFavouritesSchema>;
export const SetAddonFavouritesRequestSchema = z.strictObject({
  items: z
    .array(ChosenAddonSchema)
    .max(MAX_CHOSEN_ADDONS)
    .refine(
      (items) =>
        new Set(items.map((item) => `${item.list}|${item.name.toLowerCase()}`)).size ===
        items.length,
      'Each add-on can be a favourite once',
    ),
});
export type SetAddonFavouritesRequest = z.infer<typeof SetAddonFavouritesRequestSchema>;

const LineValues = z
  .partialRecord(
    z.enum(SECTION_LINE_KEYS),
    blankAsNull(
      z
        .string()
        .trim()
        .regex(/^\d{1,13}$/, 'Enter a whole number, digits only'),
    ),
  )
  .default({});

const ProductCodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Z][A-Z0-9_]{1,39}$/, 'Choose a policy');

const RowIdSchema = z.string().trim().min(1).max(40);

/** A Fire item added on the case: its description and the figures typed for the whole case. */
export const FireExtraInputSchema = z.strictObject({
  id: RowIdSchema,
  description: z.string().trim().min(1, 'Describe the item').max(300, 'This is too long'),
  /** Renewals: last year's sum insured. */
  existing: OptionalRupees.default(null),
  /** Renewals: Option 1 as typed; blank adds up the locations. */
  option1: OptionalRupees.default(null),
  option2: OptionalRupees.default(null),
  option3: OptionalRupees.default(null),
});
export type FireExtraInput = z.infer<typeof FireExtraInputSchema>;

/** One place a floater covers; its own sum insured is optional, as the floater's is over all. */
export const FloaterLocationSchema = z.strictObject({
  address: z.string().trim().min(1, 'Enter the location').max(500, 'This is too long'),
  pincode: blankAsNull(
    z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit pincode'),
  ).default(null),
  sumInsured: OptionalRupees.default(null),
});
export type FloaterLocation = z.infer<typeof FloaterLocationSchema>;
/** POST .../data-sheet/floater-import: the places read from an uploaded list; nothing is saved. */
export const FloaterImportSchema = z.object({
  items: z.array(
    z.object({
      address: z.string(),
      pincode: z.string().nullable(),
      sumInsured: z.string().nullable(),
    }),
  ),
  warnings: z.array(z.string()),
});
export type FloaterImport = z.infer<typeof FloaterImportSchema>;

export const LocationDataInputSchema = z.strictObject({
  locationId: ObjectIdSchema,
  /** D1: the location's buildings (any number), all in the Fire BUILDING line. */
  buildings: z.array(BuildingInputSchema).max(MAX_BUILDINGS).default([]),
  fire: z.array(FireItemInputSchema).max(FIRE_ITEMS.length),
  /** The sum insured here of each Fire item added on the case (fireExtras), by its id. */
  extras: z
    .array(z.strictObject({ id: RowIdSchema, amount: OptionalRupees }))
    .max(MAX_FIRE_EXTRAS)
    .default([]),
  hypothecation: OptionalText(300),
  openStock: OptionalText(300),
  risk: RiskDetailsInputSchema,
});

/** The policy period is required, new business and renewals alike. */
const PolicyStartSchema = z.iso.date({ error: 'Enter the start of the policy period' });
const PolicyEndSchema = z.iso.date({ error: 'Enter the end of the policy period' });

export const DataSheetInputSchema = z
  .strictObject({
    dueDate: z.iso.date({ error: 'Enter the date quotes are needed by' }),
    policyStart: PolicyStartSchema,
    policyEnd: PolicyEndSchema,
    locations: z.array(LocationDataInputSchema).max(200),
    /** Proposed Option 2 for each Fire line; blank when there is no second option. */
    fireOption2: z.array(z.strictObject({ group: z.enum(FIRE_GROUPS), amount: OptionalRupees })),
    /**
     * Proposed Option 3 for each Fire line; blank when there is no third option. Option 3 is a
     * Fire figure only: the other sections are quoted at their Option 1 figures in it.
     */
    fireOption3: z
      .array(z.strictObject({ group: z.enum(FIRE_GROUPS), amount: OptionalRupees }))
      .default([]),
    /**
     * Proposed Option 1 override for each Fire line (renewal and roll-on only): when entered,
     * these replace the auto-calculated location totals for the Proposed – Option 1 column.
     * Blank on new business; also blank on a renewal until the team types the figures.
     */
    fireOption1: z
      .array(z.strictObject({ group: z.enum(FIRE_GROUPS), amount: OptionalRupees }))
      .default([]),
    /** Fire items added after item 7, with their own descriptions. */
    fireExtras: z
      .array(FireExtraInputSchema)
      .max(MAX_FIRE_EXTRAS, `Add at most ${MAX_FIRE_EXTRAS} items`)
      .default([]),
    /** Fire's add-on covers asked for (C-6). */
    fireCovers: z.array(CoverInputSchema).max(50).default([]),
    /**
     * The product (C-1): blank follows the suggestion from the Fire sum insured. A product the
     * suggestion does not hold needs the reason.
     */
    product: z
      .strictObject({ code: blankAsNull(ProductCodeSchema), reason: OptionalText(300) })
      .default({ code: null, reason: null }),
    /** Add-on covers chosen from the product's lists (C-4). */
    addons: z.array(ChosenAddonSchema).max(MAX_CHOSEN_ADDONS).default([]),
    /**
     * The policy in force as the Existing column (C-2): last year's on a renewal, the client's
     * current policy on new business. A renewal's starts as the policy software's copy; what is
     * typed here is used instead. Blank throughout: the software's copy, or none.
     */
    existing: z
      .strictObject({
        insurer: OptionalText(200),
        policyNumber: OptionalText(100),
        fireLines: z
          .array(z.strictObject({ group: z.enum(FIRE_GROUPS), amount: OptionalRupees }))
          .max(FIRE_GROUPS.length),
        /** The Fire total when no line is given. */
        fireTotal: OptionalRupees,
        /** The expiring policy's premium before and with GST, its claims and what changes now. */
        netPremium: OptionalRupees.default(null),
        premiumInclGst: OptionalRupees.default(null),
        claims: OptionalText(1000).default(null),
        changes: OptionalText(1000).default(null),
      })
      .nullable()
      .default(null),
    sections: z.array(
      z.strictObject({
        code: z.enum(OTHER_SECTIONS),
        included: z.boolean(),
        proposed1: OptionalRupees,
        proposed2: OptionalRupees,
        /** The Existing column's sum insured (C-2). */
        existing: OptionalRupees.default(null),
        /** The section's lines (SECTION_LINES), by key: digits, blank for none. */
        lines: LineValues,
        /** Option 2 of the lines (C-2). */
        lines2: LineValues,
        /** The Existing column's lines (C-2). */
        existingLines: LineValues,
        /** Burglary and Burglary Floater: 100% or first loss (C-3). */
        basis: z.enum(BURGLARY_BASES).nullable().default(null),
        /** Option 2 and the expiring policy on another basis than Option 1; blank: the same. */
        basis2: z.enum(BURGLARY_BASES).nullable().default(null),
        existingBasis: z.enum(BURGLARY_BASES).nullable().default(null),
        /** The sum insured split by risk location, where the case has several. */
        byLocation: z
          .array(z.strictObject({ locationId: ObjectIdSchema, amount: OptionalRupees }))
          .max(200)
          .default([]),
        /** The places a floater covers (FLOATER_SECTIONS). */
        floater: z
          .array(FloaterLocationSchema)
          .max(MAX_FLOATER_LOCATIONS, `Add at most ${MAX_FLOATER_LOCATIONS} locations`)
          .default([]),
        /** The section's add-on covers asked for (C-6). */
        covers: z.array(CoverInputSchema).max(50).default([]),
        /** The annexure grid of an annexure section (ANNEXURE_SECTIONS). */
        annexure: z.array(AnnexureRowInputSchema).max(MAX_ANNEXURE_ROWS).default([]),
      }),
    ),
    claims: z
      .array(
        z.strictObject({
          period: z.string().trim().min(1, 'Enter the policy period').max(20),
          policyType: OptionalText(100),
          sumInsured: OptionalRupees,
          premium: OptionalRupees,
          claimedAmount: OptionalRupees,
          remarks: OptionalText(300),
          insurer: OptionalText(200),
        }),
      )
      .max(MAX_CLAIM_ROWS, `Add at most ${MAX_CLAIM_ROWS} years of claims`),
    notes: OptionalText(1000),
    /** What the case prints on its documents. */
    print: PrintOptionsSchema.default(DEFAULT_PRINT_OPTIONS),
  })
  .superRefine((sheet, context) => {
    checkPeriod(sheet, context);
    const extraIds = sheet.fireExtras.map((extra) => extra.id);
    if (new Set(extraIds).size !== extraIds.length) {
      context.addIssue({ code: 'custom', path: ['fireExtras'], message: 'Each item once' });
    }
    sheet.sections.forEach((section, index) => {
      const allowed = new Set<string>(
        (SECTION_LINES[section.code as SectionWithLines] ?? []).map((line) => line.key),
      );
      for (const field of ['lines', 'lines2', 'existingLines'] as const) {
        for (const key of Object.keys(section[field])) {
          if (!allowed.has(key)) {
            context.addIssue({
              code: 'custom',
              path: ['sections', index, field, key],
              message: `${OTHER_SECTION_LABELS[section.code]} has no such line`,
            });
          }
        }
      }
      if (section.floater.length > 0 && !isFloaterSection(section.code)) {
        context.addIssue({
          code: 'custom',
          path: ['sections', index, 'floater'],
          message: `${OTHER_SECTION_LABELS[section.code]} is not a floater`,
        });
      }
      if (
        (section.basis !== null || section.basis2 !== null || section.existingBasis !== null) &&
        !hasBasis(section.code)
      ) {
        context.addIssue({
          code: 'custom',
          path: ['sections', index, 'basis'],
          message: `${OTHER_SECTION_LABELS[section.code]} has no basis`,
        });
      }
      if (section.annexure.length > 0 && !isAnnexureSection(section.code)) {
        context.addIssue({
          code: 'custom',
          path: ['sections', index, 'annexure'],
          message: `${OTHER_SECTION_LABELS[section.code]} has no annexure`,
        });
      }
    });
    const chosen = sheet.addons.map((addon) => `${addon.list}|${addon.name.toLowerCase()}`);
    if (new Set(chosen).size !== chosen.length) {
      context.addIssue({
        code: 'custom',
        path: ['addons'],
        message: 'Each add-on can be chosen once',
      });
    }
    if (sheet.product.code === null && sheet.product.reason !== null) {
      context.addIssue({
        code: 'custom',
        path: ['product', 'code'],
        message: 'Choose the policy the reason is for',
      });
    }
    // Typed Existing figures need the policy they come from.
    if (sheet.existing && sheet.existing.insurer === null && hasExistingFigures(sheet)) {
      context.addIssue({
        code: 'custom',
        path: ['existing', 'insurer'],
        message: 'Enter the existing policy’s insurer',
      });
    }
    const ids = sheet.locations.map((location) => location.locationId);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        path: ['locations'],
        message: 'Each location can be added once',
      });
    }
  });
export type DataSheetInput = z.infer<typeof DataSheetInputSchema>;

/** True when the Data Sheet types any Existing figure (C-2). */
export function hasExistingFigures(sheet: {
  existing: {
    fireLines: { amount: string | null }[];
    fireTotal: string | null;
    netPremium?: string | null;
    premiumInclGst?: string | null;
    claims?: string | null;
    changes?: string | null;
  } | null;
  fireExtras?: { existing?: string | null }[];
  sections: {
    existing?: string | null;
    existingLines?: Partial<Record<string, string | null | undefined>>;
  }[];
}): boolean {
  return (
    Boolean(sheet.existing?.fireTotal) ||
    Boolean(sheet.existing?.netPremium) ||
    Boolean(sheet.existing?.premiumInclGst) ||
    Boolean(sheet.existing?.claims) ||
    Boolean(sheet.existing?.changes) ||
    Boolean(sheet.fireExtras?.some((extra) => extra.existing)) ||
    Boolean(sheet.existing?.fireLines.some((line) => line.amount)) ||
    sheet.sections.some(
      (section) =>
        Boolean(section.existing) ||
        Object.values(section.existingLines ?? {}).some((value) => Boolean(value)),
    )
  );
}
export type DataSheetFormValues = z.input<typeof DataSheetInputSchema>;

/** Policy period check shared by creation and the Data Sheet. */
function checkPeriod(period: { policyStart: string; policyEnd: string }, context: z.RefinementCtx) {
  if (period.policyEnd <= period.policyStart) {
    context.addIssue({
      code: 'custom',
      path: ['policyEnd'],
      message: 'The policy period must end after it starts',
    });
  }
}

export const CreateProposalRequestSchema = z
  .strictObject({
    type: ProposalTypeSchema.default('NEW'),
    clientId: ObjectIdSchema,
    locationIds: z.array(ObjectIdSchema).max(200),
    /** Which of the client's GST registrations the policy is for; its main one when left out. */
    gstin: z.string().trim().max(20).optional(),
    /** Assigned staff; the creator when left out. */
    ownerId: ObjectIdSchema.optional(),
    policyStart: PolicyStartSchema,
    policyEnd: PolicyEndSchema,
    dueDate: z.iso.date({ error: 'Enter the date quotes are needed by' }),
  })
  .superRefine(checkPeriod);
export type CreateProposalRequest = z.infer<typeof CreateProposalRequestSchema>;
export type CreateProposalFormValues = z.input<typeof CreateProposalRequestSchema>;

/** Moves a case to the next stage, or closes it (with the reason). */
export const MoveProposalStageRequestSchema = z
  .strictObject({
    stage: ProposalStageSchema,
    reason: blankAsNull(z.string().trim().max(300, 'This is too long')).default(null),
  })
  .refine((body) => body.stage !== 'CLOSED' || body.reason !== null, {
    path: ['reason'],
    message: 'Say why the case is closed',
  });
export type MoveProposalStageRequest = z.infer<typeof MoveProposalStageRequestSchema>;

// The existing policy of a renewal, from the policy administration software (public API).

const POLICY_SECTION_CODES = ['FIRE', ...OTHER_SECTIONS] as const;

/** Last year's policy as copied onto a renewal: the "Existing" column. Whole rupees as strings. */
export const ExistingPolicySchema = z.object({
  /** Where it came from, for example the software's name. */
  source: z.string(),
  fetchedAt: IsoDateTimeSchema,
  insurer: z.string(),
  policyNumber: z.string(),
  product: z.string().nullable(),
  periodStart: z.iso.date().nullable(),
  periodEnd: z.iso.date().nullable(),
  /** Sum insured and premium per section; FIRE is the Fire & Allied Perils total. */
  sections: z.array(
    z.object({
      code: z.enum(POLICY_SECTION_CODES),
      sumInsured: z.string(),
      premium: z.string().nullable(),
    }),
  ),
  /** The Fire sum insured by RFQ line, when the source gives it. */
  fireLines: z.array(z.object({ group: z.enum(FIRE_GROUPS), sumInsured: z.string() })),
  totalSumInsured: z.string(),
  netPremium: z.string().nullable(),
  gst: z.string().nullable(),
  totalPremium: z.string().nullable(),
});
export type ExistingPolicy = z.infer<typeof ExistingPolicySchema>;

export const EXISTING_POLICY_STATUSES = [
  'FOUND',
  'NOT_FOUND',
  'UNAVAILABLE',
  'NOT_CONFIGURED',
] as const;
/** What the last lookup of the existing policy found. */
export const ExistingPolicyLookupSchema = z.object({
  status: z.enum(EXISTING_POLICY_STATUSES),
  policy: ExistingPolicySchema.nullable(),
  /** Why nothing was found, for the screen. */
  message: z.string().nullable(),
  checkedAt: IsoDateTimeSchema,
});
export type ExistingPolicyLookup = z.infer<typeof ExistingPolicyLookupSchema>;
export const LastPolicyQuerySchema = z.strictObject({ clientId: ObjectIdSchema });

/** Staff a case can be assigned to: active users who may edit proposals. */
/** GET /proposals/owners: owners for a case of this line of business (they must be able to edit it). */
export const ProposalOwnersQuerySchema = z.strictObject({
  product: z.enum(['PROPERTY', 'GMC', 'GPA', 'GTLI']).default('PROPERTY'),
});
export type ProposalOwnersQuery = z.output<typeof ProposalOwnersQuerySchema>;

export const ProposalOwnersResponseSchema = z.object({
  items: z.array(z.object({ id: ObjectIdSchema, name: z.string(), email: z.string() })),
});
export type ProposalOwnersResponse = z.infer<typeof ProposalOwnersResponseSchema>;

export const SetProposalInsurersRequestSchema = z.strictObject({
  insurerIds: z
    .array(ObjectIdSchema)
    .max(MAX_PROPOSAL_INSURERS, `Choose at most ${MAX_PROPOSAL_INSURERS} insurers`)
    .refine((ids) => new Set(ids).size === ids.length, 'Each insurer can be chosen once'),
});
export type SetProposalInsurersRequest = z.infer<typeof SetProposalInsurersRequestSchema>;

export const MarkRfqSentRequestSchema = z.strictObject({
  insurerIds: z
    .array(ObjectIdSchema)
    .min(1, 'Choose the insurers the RFQ was sent to')
    .max(MAX_PROPOSAL_INSURERS),
  /** The quote due date given to these insurers; the case's due date when left out. */
  dueDate: z.iso.date().optional(),
});
export type MarkRfqSentRequest = z.infer<typeof MarkRfqSentRequestSchema>;

// Responses

const FireItemSchema = z.object({
  key: z.enum(FIRE_ITEM_KEYS),
  sqFt: z.string().nullable(),
  ratePerSqFt: z.string().nullable(),
  /** As typed. */
  amount: z.string().nullable(),
  /** The amount used: typed, or area × rate (exact) for a measured item. */
  sumInsured: z.string(),
});

/** D1: a building on a location, with its own sum insured; part of the Fire BUILDING line. */
const BuildingSchema = z.object({
  name: z.string().nullable(),
  sqFt: z.string().nullable(),
  ratePerSqFt: z.string().nullable(),
  /** As typed. */
  amount: z.string().nullable(),
  /** The amount used: typed, or area × rate (exact). */
  sumInsured: z.string(),
});
export type Building = z.infer<typeof BuildingSchema>;

export const ProposalLocationSchema = z.object({
  locationId: ObjectIdSchema,
  /** The risk location as it is now in the client master. Null if it no longer exists. */
  location: z
    .object({
      name: z.string(),
      address: AddressSchema,
      district: z.string(),
      eqZone: EqZoneSchema.nullable(),
      /** The location's own occupancy, or the client's. Null only if neither is recorded. */
      occupancy: OccupancyRefSchema.nullable(),
    })
    .nullable(),
  /** D1: the location's buildings and their total sum insured. */
  buildings: z.array(BuildingSchema),
  buildingsTotal: z.string(),
  fire: z.array(FireItemSchema),
  /** The sum insured here of each Fire item added on the case. */
  extras: z.array(z.object({ id: z.string(), amount: z.string().nullable() })).default([]),
  fireTotal: z.string(),
  hypothecation: z.string().nullable(),
  openStock: z.string().nullable(),
  risk: z.record(z.string(), z.string().nullable()),
});
export type ProposalLocation = z.infer<typeof ProposalLocationSchema>;

export const ProposalInsurerSchema = z.object({
  insurerId: ObjectIdSchema,
  company: z.string(),
  branch: z.string(),
  rfqEmails: z.array(z.string()),
  /** The branch's contacts that have an email, as the send screen offers them. */
  contacts: z.array(
    z.object({ name: z.string(), designation: z.string().nullable(), email: z.string() }),
  ),
  active: z.boolean(),
  status: InsurerStatusSchema,
  /**
   * The RFQ can go to this insurer: it never has, or the Data Sheet has a newer version than the
   * one it was sent.
   */
  rfqDue: z.boolean().default(false),
  /** APP: emailed from the app; OUTSIDE: marked as sent by hand. Null until sent. */
  sentVia: z.enum(['APP', 'OUTSIDE']).nullable(),
  sentAt: IsoDateTimeSchema.nullable(),
  sentBy: z.string().nullable(),
  /** The date this insurer was asked to quote by. */
  dueDate: z.iso.date().nullable(),
  /** Sent or reminded, and the due date has passed (India time). */
  overdue: z.boolean(),
  reminderCount: z.number().int().min(0),
  lastRemindedAt: IsoDateTimeSchema.nullable(),
  /** The answer last recorded. */
  response: z
    .object({
      status: z.enum(RESPONSE_STATUSES),
      note: z.string().nullable(),
      at: IsoDateTimeSchema,
      by: z.string(),
    })
    .nullable(),
  /** The last mail the app sent or tried to send to this insurer. */
  lastMail: z
    .object({
      id: ObjectIdSchema,
      kind: z.enum(['RFQ', 'REMINDER']),
      at: IsoDateTimeSchema,
      result: z.enum(['DELIVERED', 'OUTBOX', 'FAILED']),
    })
    .nullable(),
});
export type ProposalInsurer = z.infer<typeof ProposalInsurerSchema>;

/** A section's add-on cover: asked for, not asked for, or not yet answered (null). */
const CoverSchema = z.object({ name: z.string(), required: z.boolean().nullable() });
export type Cover = z.infer<typeof CoverSchema>;

export const PRODUCT_SOURCES = ['SUGGESTED', 'CHOSEN', 'OVERRIDE'] as const;
export type ProductSource = (typeof PRODUCT_SOURCES)[number];

export const ProposalRecordSchema = z.object({
  id: ObjectIdSchema,
  reference: z.string(),
  type: ProposalTypeSchema,
  stage: ProposalStageSchema,
  /** The stage the team can move the case to next; null while the stage follows the work. */
  nextStage: ProposalStageSchema.nullable(),
  /** Why the case was closed. */
  closedReason: z.string().nullable(),
  /** In the Deleted bin since, and by whom; null for a live case. */
  deleted: z.object({ at: IsoDateTimeSchema, by: z.string() }).nullable(),
  client: z.object({
    id: ObjectIdSchema,
    name: z.string(),
    gstin: z.string().nullable(),
    city: z.string(),
    state: z.string(),
  }),
  owner: z.object({ id: ObjectIdSchema, name: z.string() }),
  dueDate: z.iso.date(),
  policyStart: z.iso.date().nullable(),
  /** Null with a null start: 1 year from the date of payment. */
  policyEnd: z.iso.date().nullable(),
  /** Renewals: last year's policy (the Existing column), and what its lookup found. */
  existingPolicy: ExistingPolicySchema.nullable(),
  existingPolicyLookup: ExistingPolicyLookupSchema.omit({ policy: true }).nullable(),
  /**
   * Renewals: the Existing column's policy (C-2). Its figures are on the Fire lines and sections:
   * typed on the Data Sheet, else the policy software's copy. Null when there is neither.
   */
  existing: z
    .object({
      insurer: z.string(),
      policyNumber: z.string().nullable(),
      source: z.enum(['POLICY_SOFTWARE', 'DATA_SHEET']),
      /** The expiring policy's premium, claims and the changes now asked for. */
      netPremium: z.string().nullable().default(null),
      premiumInclGst: z.string().nullable().default(null),
      claims: z.string().nullable().default(null),
      changes: z.string().nullable().default(null),
    })
    .nullable(),
  locations: z.array(ProposalLocationSchema),
  fire: z.object({
    groups: z.array(
      z.object({
        group: z.enum(FIRE_GROUPS),
        /** Renewals: last year's sum insured for the line. */
        existing: z.string().nullable(),
        proposed1: z.string(),
        proposed2: z.string().nullable(),
        proposed3: z.string().nullable(),
        /**
         * Renewal/roll-on: the typed override for Option 1; null when falling back to the
         * location-calculated sum. Used to reload the fireOption1 form field.
         */
        typedOption1: z.string().nullable().optional(),
      }),
    ),
    /** The items added after item 7, as lines of their own. */
    extras: z
      .array(
        z.object({
          id: z.string(),
          description: z.string(),
          existing: z.string().nullable(),
          proposed1: z.string(),
          proposed2: z.string().nullable(),
          proposed3: z.string().nullable(),
          typedOption1: z.string().nullable(),
        }),
      )
      .default([]),
    existing: z.string().nullable(),
    proposed1: z.string(),
    /** Null when no Fire line has a second option. */
    proposed2: z.string().nullable(),
    /** Null when no Fire line has a third option. */
    proposed3: z.string().nullable(),
    /** Fire's add-on covers (C-6), from the coverage section master. */
    covers: z.array(CoverSchema),
  }),
  /**
   * The product (C-1): the one chosen, else the first the Fire sum insured suggests. OVERRIDE is a
   * product the suggestion does not hold (it carries the reason). Null until there is either.
   */
  product: z
    .object({
      code: z.string(),
      name: z.string(),
      source: z.enum(PRODUCT_SOURCES),
      reason: z.string().nullable(),
    })
    .nullable(),
  /** The add-on lists the product offers, and the add-ons chosen from them (C-4). */
  addonLists: z.array(z.enum(ADDON_LISTS)),
  addons: z.array(z.object({ list: z.enum(ADDON_LISTS), name: z.string() })),
  /**
   * The other sections in the coverage section master's order and wording. A section switched off
   * in the master is left out unless this proposal already includes it.
   */
  sections: z.array(
    z.object({
      code: z.enum(OTHER_SECTIONS),
      name: z.string(),
      included: z.boolean(),
      /** Renewals: last year's sum insured. */
      existing: z.string().nullable(),
      /**
       * For an annexure section with rows, their total; for FLOP, the annual gross profit; for
       * Burglary with a basis, the Fire contents (Option 2: the contents lines given a second figure).
       */
      proposed1: z.string().nullable(),
      proposed2: z.string().nullable(),
      /** The section's lines by key (every line of the section, null when blank). */
      lines: z.record(z.string(), z.string().nullable()),
      /** The lines' Option 2 and last year's figures (C-2). */
      lines2: z.record(z.string(), z.string().nullable()),
      existingLines: z.record(z.string(), z.string().nullable()),
      /** Burglary and Burglary Floater (C-3): the basis and the sum insured on it per option. */
      basis: z.enum(BURGLARY_BASES).nullable(),
      /** The basis of Option 2 and of the expiring policy, when not Option 1's. */
      basis2: z.enum(BURGLARY_BASES).nullable().default(null),
      existingBasis: z.enum(BURGLARY_BASES).nullable().default(null),
      basisAmounts: z
        .object({
          existing: z.string().nullable().optional(),
          proposed1: z.string().nullable(),
          proposed2: z.string().nullable(),
        })
        .nullable(),
      /** The section's add-on covers (C-6), from the coverage section master. */
      covers: z.array(CoverSchema),
      /**
       * The sum insured by risk location: as typed, or the Fire contents of each location for a
       * Burglary on a basis. Empty when it is not split.
       */
      byLocation: z.array(z.object({ locationId: z.string(), amount: z.string() })).default([]),
      /** The places a floater covers. */
      floater: z
        .array(
          z.object({
            address: z.string(),
            pincode: z.string().nullable(),
            sumInsured: z.string().nullable(),
          }),
        )
        .default([]),
      annexure: z.array(
        z.object({
          description: z.string(),
          quantity: z.string().nullable(),
          dimensions: z.string().nullable(),
          makeModel: z.string().nullable(),
          serialNo: z.string().nullable(),
          year: z.string().nullable(),
          sumInsured: z.string(),
        }),
      ),
    }),
  ),
  /** Products whose range in the product master holds the Fire Option 1 sum insured. */
  suggestedProducts: z.array(z.object({ code: z.string(), name: z.string(), range: z.string() })),
  /**
   * GST % from the tax master when the proposal was created; it does not change when the rate
   * does. Null for proposals created before the tax master existed.
   */
  gstRatePercent: z.string().nullable(),
  claims: z.array(
    z.object({
      period: z.string(),
      policyType: z.string().nullable(),
      sumInsured: z.string().nullable(),
      premium: z.string().nullable(),
      claimedAmount: z.string().nullable(),
      remarks: z.string().nullable(),
      insurer: z.string().nullable(),
    }),
  ),
  notes: z.string().nullable(),
  /** What the case prints on its documents. */
  print: PrintOptionsSchema.default(DEFAULT_PRINT_OPTIONS),
  /** The Data Sheet's version: 1 until it changes after the RFQ has gone out, then 2, 3... */
  dataSheetVersion: z.number().int().min(1).default(1),
  /** What the Data Sheet still needs before the RFQ; empty when complete. */
  missing: z.array(z.string()),
  /** The RFQ has gone to an insurer: saving a changed Data Sheet makes its next version. */
  issued: z.boolean().default(false),
  /** The Data Sheet can no longer change: the case is placed or closed. */
  locked: z.boolean(),
  insurers: z.array(ProposalInsurerSchema),
  activity: z.array(
    z.object({
      at: IsoDateTimeSchema,
      actor: z.string(),
      /** The actor's current role label (A1), or null when the actor is unknown. */
      actorRole: z.string().nullable(),
      message: z.string(),
    }),
  ),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type ProposalRecord = z.infer<typeof ProposalRecordSchema>;

export const ProposalListQuerySchema = z.strictObject({
  type: ProposalTypeSchema.optional(),
  stage: ProposalStageSchema.optional(),
  clientId: ObjectIdSchema.optional(),
  /** true: the cases in the Deleted bin instead (needs proposals.delete). */
  deleted: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  limit: LimitSchema,
  cursor: CursorSchema.optional(),
});
export type ProposalListQuery = z.infer<typeof ProposalListQuerySchema>;

export const ProposalListResponseSchema = paginatedSchema(ProposalRecordSchema);
export type ProposalListResponse = z.infer<typeof ProposalListResponseSchema>;

/** GET .../data-sheet/download: as Excel or PDF, to fill (proposed blank) or as the case has it. */
export const DataSheetDownloadQuerySchema = z.strictObject({
  format: z.enum(['xlsx', 'pdf']).default('xlsx'),
  /** blank: the Existing column filled and Proposed left for the client; filled: both. */
  proposed: z.enum(['blank', 'filled']).default('filled'),
  /** An earlier version of the Data Sheet; the current one when left out. */
  version: z.coerce.number().int().min(1).optional(),
});
export type DataSheetDownloadQuery = z.infer<typeof DataSheetDownloadQuerySchema>;

export const ProposalIdParamsSchema = z.strictObject({ id: ObjectIdSchema });

/** One insurer on one case. */
export const ProposalInsurerParamsSchema = z.strictObject({
  id: ObjectIdSchema,
  insurerId: ObjectIdSchema,
});

/** Records an insurer's answer to the RFQ (E-4). */
export const RecordInsurerResponseRequestSchema = z
  .strictObject({
    status: z.enum(RESPONSE_STATUSES),
    note: blankAsNull(z.string().trim().max(500, 'Keep the note under 500 characters')).optional(),
  })
  // Q-5: a decline is recorded with the insurer's reason.
  .refine((body) => body.status !== 'DECLINED' || Boolean(body.note), {
    path: ['note'],
    message: 'Give the reason the insurer declined',
  });
export type RecordInsurerResponseRequest = z.infer<typeof RecordInsurerResponseRequestSchema>;
