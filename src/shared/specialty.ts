import { z } from 'zod';
import type { AddonList } from './addon-lists.ts';
import { IsoDateTimeSchema, ObjectIdSchema } from './common.ts';
import { compareDecimal, ebPremium, percentOfSumInsured, sumMoney } from './eb-money.ts';
import { DEFAULT_PRINT_OPTIONS, PrintOptionsSchema } from './print-options.ts';

// Engineering, Marine and Miscellaneous lines in the client's formats (new-implementation/*.xlsx,
// Dec 2026): Contractor's / Erection All Risk and Contractor's Plant & Machinery; Marine Open
// Policy, Sales Turnover Policy and Specific Voyage; Custom Duty Package, House Holder, Jeweller's
// Block, Event and Golfer's Indemnity. Each format is a schedule: the policy's details, the sum
// insured items, the covers and excesses insurers answer, the warranties and clauses they accept,
// the premium per option, the payee and the expiring policy. A case runs as a Property (Fire) case
// does: the policy period and the date quotes are needed by are required, the RFQ goes to
// insurers, their quotes are compared on the QCR and the recommended insurer is placed (no client
// approval step). Every list starts from the client's format and is added to on the go.

export const SPECIALTY_LINES = ['ENGINEERING', 'MARINE', 'MISC'] as const;
export type SpecialtyLine = (typeof SPECIALTY_LINES)[number];
export const SPECIALTY_LINE_LABELS: Record<SpecialtyLine, string> = {
  ENGINEERING: 'Engineering',
  MARINE: 'Marine',
  MISC: 'Miscellaneous',
};

export const SPECIALTY_PRODUCTS = [
  'CAR_EAR',
  'CPM',
  'MARINE_MOP',
  'MARINE_STOP',
  'MARINE_SPECIFIC',
  'CUSTOM_DUTY',
  'HOUSE_HOLDER',
  'JEWELLERS_BLOCK',
  'EVENT',
  'GOLFER',
] as const;
export const SpecialtyProductSchema = z.enum(SPECIALTY_PRODUCTS, { error: 'Choose the policy' });
export type SpecialtyProduct = (typeof SPECIALTY_PRODUCTS)[number];

export const SPECIALTY_PRODUCT_LINES: Record<SpecialtyProduct, SpecialtyLine> = {
  CAR_EAR: 'ENGINEERING',
  CPM: 'ENGINEERING',
  MARINE_MOP: 'MARINE',
  MARINE_STOP: 'MARINE',
  MARINE_SPECIFIC: 'MARINE',
  CUSTOM_DUTY: 'MISC',
  HOUSE_HOLDER: 'MISC',
  JEWELLERS_BLOCK: 'MISC',
  EVENT: 'MISC',
  GOLFER: 'MISC',
};

export const SPECIALTY_PRODUCT_LABELS: Record<SpecialtyProduct, string> = {
  CAR_EAR: 'Contractor’s / Erection All Risk (CAR / EAR)',
  CPM: 'Contractor’s Plant & Machinery (CPM)',
  MARINE_MOP: 'Marine Open Policy (MOP)',
  MARINE_STOP: 'Marine Sales Turnover Policy (STOP)',
  MARINE_SPECIFIC: 'Marine Specific Voyage',
  CUSTOM_DUTY: 'Custom Duty Package',
  HOUSE_HOLDER: 'House Holder',
  JEWELLERS_BLOCK: 'Jeweller’s Block',
  EVENT: 'Event',
  GOLFER: 'Golfer’s Indemnity',
};

/** The policy type printed on every document, as the client's formats spell it. */
export const SPECIALTY_POLICY_TYPES: Record<SpecialtyProduct, string> = {
  CAR_EAR: 'Erection All Risk (EAR) Insurance / Contractor All Risk (CAR) Insurance',
  CPM: 'Contractor’s Plant & Machinery Policy',
  MARINE_MOP: 'Marine Open Policy (MOP)',
  MARINE_STOP: 'Marine Sales Turnover Policy (STOP)',
  MARINE_SPECIFIC: 'Marine Specific Voyage / Marine Single Transit Policy',
  CUSTOM_DUTY: 'CUSTOM DUTY PACKAGE INSURANCE',
  HOUSE_HOLDER: 'HOUSE HOLDER INSURANCE POLICY',
  JEWELLERS_BLOCK: 'JEWELLER’S BLOCK INSURANCE',
  EVENT: 'EVENT INSURANCE',
  GOLFER: 'GOLFER’S INDEMNITY POLICY',
};

/** The product's part of a list link: /specialty?product=car-ear. */
export const SPECIALTY_PRODUCT_SLUGS: Record<SpecialtyProduct, string> = {
  CAR_EAR: 'car-ear',
  CPM: 'cpm',
  MARINE_MOP: 'marine-open',
  MARINE_STOP: 'marine-stop',
  MARINE_SPECIFIC: 'marine-specific',
  CUSTOM_DUTY: 'custom-duty',
  HOUSE_HOLDER: 'house-holder',
  JEWELLERS_BLOCK: 'jewellers-block',
  EVENT: 'event',
  GOLFER: 'golfer',
};

export function specialtyProductOfSlug(slug: string | null | undefined): SpecialtyProduct | null {
  return SPECIALTY_PRODUCTS.find((product) => SPECIALTY_PRODUCT_SLUGS[product] === slug) ?? null;
}

/** The line of a list link: /specialty?line=marine. */
export const SPECIALTY_LINE_SLUGS: Record<SpecialtyLine, string> = {
  ENGINEERING: 'engineering',
  MARINE: 'marine',
  MISC: 'misc',
};

export function specialtyLineOfSlug(slug: string | null | undefined): SpecialtyLine | null {
  return SPECIALTY_LINES.find((line) => SPECIALTY_LINE_SLUGS[line] === slug) ?? null;
}

/** Each product's yearly reference series: CAR-2026-0001. */
export const SPECIALTY_REFERENCE_PREFIXES: Record<SpecialtyProduct, string> = {
  CAR_EAR: 'CAR',
  CPM: 'CPM',
  MARINE_MOP: 'MOP',
  MARINE_STOP: 'STOP',
  MARINE_SPECIFIC: 'MSV',
  CUSTOM_DUTY: 'CDP',
  HOUSE_HOLDER: 'HHP',
  JEWELLERS_BLOCK: 'JBI',
  EVENT: 'EVT',
  GOLFER: 'GLF',
};

/** The add-on master list of each product: covers offered on a case beside its format's. */
export const SPECIALTY_ADDON_LISTS: Record<SpecialtyProduct, AddonList> = {
  CAR_EAR: 'CAR_EAR',
  CPM: 'CPM',
  MARINE_MOP: 'MARINE_CARGO',
  MARINE_STOP: 'MARINE_CARGO',
  MARINE_SPECIFIC: 'MARINE_CARGO',
  CUSTOM_DUTY: 'CUSTOM_DUTY',
  HOUSE_HOLDER: 'HOUSE_HOLDER',
  JEWELLERS_BLOCK: 'JEWELLERS_BLOCK',
  EVENT: 'EVENT',
  GOLFER: 'GOLFER',
};

/**
 * What a product's format has beyond the common schedule: a premium worked out from a policy rate
 * (Marine: net = total sum insured × rate / 100) with stamp duty, premium instalments (CAR / EAR),
 * the warranties and clauses printed on the RFQ, or left to the insurers' quotes, and the
 * expiring policy's project details (CAR / EAR).
 */
export const SPECIALTY_FEATURES: Record<
  SpecialtyProduct,
  {
    rate: boolean;
    stampDuty: boolean;
    installments: boolean;
    conditionsOnRfq: boolean;
    projectExpiry: boolean;
    renewals: boolean;
  }
> = {
  CAR_EAR: {
    rate: false,
    stampDuty: false,
    installments: true,
    conditionsOnRfq: false,
    projectExpiry: true,
    renewals: true,
  },
  CPM: {
    rate: false,
    stampDuty: false,
    installments: false,
    conditionsOnRfq: false,
    projectExpiry: false,
    renewals: true,
  },
  MARINE_MOP: {
    rate: true,
    stampDuty: true,
    installments: false,
    conditionsOnRfq: true,
    projectExpiry: false,
    renewals: true,
  },
  MARINE_STOP: {
    rate: true,
    stampDuty: true,
    installments: false,
    conditionsOnRfq: true,
    projectExpiry: false,
    renewals: true,
  },
  // "Always new proposal".
  MARINE_SPECIFIC: {
    rate: true,
    stampDuty: true,
    installments: false,
    conditionsOnRfq: false,
    projectExpiry: false,
    renewals: false,
  },
  CUSTOM_DUTY: {
    rate: false,
    stampDuty: false,
    installments: false,
    conditionsOnRfq: true,
    projectExpiry: false,
    renewals: true,
  },
  HOUSE_HOLDER: {
    rate: false,
    stampDuty: false,
    installments: false,
    conditionsOnRfq: true,
    projectExpiry: false,
    renewals: true,
  },
  JEWELLERS_BLOCK: {
    rate: false,
    stampDuty: false,
    installments: false,
    conditionsOnRfq: true,
    projectExpiry: false,
    renewals: true,
  },
  // "All are New Proposal".
  EVENT: {
    rate: false,
    stampDuty: false,
    installments: false,
    conditionsOnRfq: false,
    projectExpiry: false,
    renewals: false,
  },
  GOLFER: {
    rate: false,
    stampDuty: false,
    installments: false,
    conditionsOnRfq: true,
    projectExpiry: false,
    renewals: true,
  },
};

export const SPECIALTY_TYPES = ['NEW', 'RENEWAL', 'ROLLOVER'] as const;
export type SpecialtyType = (typeof SPECIALTY_TYPES)[number];
export const SPECIALTY_TYPE_LABELS: Record<SpecialtyType, string> = {
  NEW: 'New business',
  RENEWAL: 'Renewal',
  ROLLOVER: 'Roll over',
};

export const MAX_SPECIALTY_OPTIONS = 4;
export const MAX_SPECIALTY_ITEMS = 80;
export const MAX_SPECIALTY_COVERS = 120;
export const MAX_SPECIALTY_EXCESSES = 40;
export const MAX_SPECIALTY_CONDITIONS = 200;
export const MAX_SPECIALTY_TABLES = 12;
export const MAX_SPECIALTY_TABLE_ROWS = 200;
export const MAX_SPECIALTY_NOTES = 10;
export const MAX_SPECIALTY_QUOTES = 10;
export const MAX_SPECIALTY_ANSWERS = 1000;
export const MAX_SPECIALTY_INSTALLMENTS = 4;
export const MAX_SPECIALTY_EXTRA_CONDITIONS = 30;

/** Short answers the screens offer for a cover or excess line. */
export const SPECIALTY_STATUS_SUGGESTIONS = [
  'Required',
  'Not required',
  'Covered',
  'Not covered',
  'As per policy wording',
  'As per expiring policy',
] as const;

const text = (max: number) => z.string().trim().max(max, 'This is too long');
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, 'This is too long')
    .nullable()
    .transform((value) => (value ? value : null));
/** A list entry's id, made by the screen so rows keep their identity while edited. */
const RowIdSchema = z.string().trim().min(1).max(40);
/** Whole rupees, digits only. */
const RupeesSchema = z.string().regex(/^\d{1,15}$/, 'Enter whole rupees, digits only');
/** Rupees with up to two decimals (a premium, stamp duty). */
const AmountSchema = z
  .string()
  .regex(/^\d{1,13}(\.\d{1,2})?$/, 'Enter an amount in rupees, for example 14891.60');
/** A policy rate in percent, for example 0.035. */
const RateSchema = z
  .string()
  .regex(/^\d{1,3}(\.\d{1,6})?$/, 'Enter the rate in percent, for example 0.035');
const DateSchema = (message: string) => z.iso.date({ error: message });

const uniqueIds = (rows: readonly { id: string }[]) =>
  new Set(rows.map((row) => row.id)).size === rows.length;

/**
 * A schedule field of a product's format: text, a longer text, a date, or a choice of the
 * format's options (one, or any number of them, the Marine "dropdowns").
 */
export const SpecialtyFieldDefSchema = z.object({
  key: z.string(),
  label: z.string(),
  kind: z.enum(['text', 'textarea', 'date', 'select', 'multi']),
  options: z.array(z.string()).optional(),
  /** Needed before the RFQ goes out. */
  required: z.boolean().optional(),
  /** The format's standard text, editable per case. */
  default: z.string().optional(),
  /** "Dialogue box" hints from the format. */
  hint: z.string().optional(),
});
export type SpecialtyFieldDef = z.infer<typeof SpecialtyFieldDefSchema>;

/** A sum insured item: a section's description with the existing and proposed sum insured. */
export const SpecialtyItemSchema = z.strictObject({
  id: RowIdSchema,
  group: optionalText(200),
  label: text(600).min(1, 'Describe the item or remove it'),
  /** What the item covers, printed on the Data Sheet only (the House Holder's column G). */
  detail: optionalText(600),
  existing: RupeesSchema.nullable(),
  proposed: RupeesSchema.nullable(),
  /** Counted in the total sum insured. */
  inTotal: z.boolean(),
});
export type SpecialtyItem = z.infer<typeof SpecialtyItemSchema>;

/**
 * A cover or excess line: its proposed value ("Required", a limit such as "10% of TSI", or blank
 * for the insurers to quote) and the policy in force's.
 */
export const SpecialtyLineSchema = z.strictObject({
  id: RowIdSchema,
  group: optionalText(200),
  label: text(600).min(1, 'Describe the line or remove it'),
  existing: optionalText(600),
  proposed: optionalText(600),
});
export type SpecialtyLineItem = z.infer<typeof SpecialtyLineSchema>;

/** A warranty, exclusion, clause or condition, with its wording: insurers tick those they accept. */
export const SpecialtyConditionSchema = z.strictObject({
  id: RowIdSchema,
  group: optionalText(200),
  label: text(3000).min(1, 'Enter the wording or remove it'),
  detail: optionalText(6000),
  /** On the policy in force, and asked for on the new one: the ticks of the QCR's columns. */
  existing: z.boolean().default(true),
  proposed: z.boolean().default(true),
});
export type SpecialtyCondition = z.infer<typeof SpecialtyConditionSchema>;

/**
 * A schedule table (House Holder's all risk items, plate glass, appliances; Jeweller's Block's
 * employees and equipment), its values totalled into a sum insured item.
 */
export const SpecialtyTableSchema = z.strictObject({
  id: RowIdSchema,
  title: text(200).min(1, 'Name the table'),
  columns: z.array(text(100)).min(1).max(10),
  rows: z
    .array(z.array(z.string().trim().max(300, 'This is too long')).max(10))
    .max(MAX_SPECIALTY_TABLE_ROWS, `Add at most ${MAX_SPECIALTY_TABLE_ROWS} rows`),
  /** The column of rupee values totalled into the item, if any. */
  valueColumn: z.number().int().min(0).max(9).nullable(),
  /** The sum insured item the table's total goes to, if any. */
  itemId: RowIdSchema.nullable(),
});
export type SpecialtyTable = z.infer<typeof SpecialtyTableSchema>;

/** A premium option insurers quote on: "With terrorism", "Option 1"… */
export const SpecialtyOptionSchema = z.strictObject({
  id: RowIdSchema,
  label: text(200).min(1, 'Name the option'),
});
export type SpecialtyOption = z.infer<typeof SpecialtyOptionSchema>;

/** The policy in force on a renewal or roll over ("Expiring policy details"). */
export const SpecialtyExistingPolicySchema = z.strictObject({
  policyNumber: optionalText(100),
  insurer: optionalText(200),
  sumInsured: RupeesSchema.nullable(),
  premium: AmountSchema.nullable(),
  policyPeriod: optionalText(200),
  projectCompletion: optionalText(1000),
  policyExtension: optionalText(1000),
  claims: optionalText(1000),
  changes: optionalText(1000),
});
export type SpecialtyExistingPolicy = z.infer<typeof SpecialtyExistingPolicySchema>;

/** A questionnaire answer's key: a question's id, or a table's id with row and column. */
export const SPECIALTY_ANSWER_KEY = /^[qt][0-9a-f]{7}(_\d{1,2})?(:\d{1,2}:\d{1,2})?$/;
export const SpecialtyAnswersSchema = z
  .record(
    z.string().regex(SPECIALTY_ANSWER_KEY, 'Unknown question'),
    z.string().max(2000, 'This answer is too long'),
  )
  .refine((answers) => Object.keys(answers).length <= MAX_SPECIALTY_ANSWERS, 'Too many answers');

/** The answer key of a table cell. */
export function specialtyCellKey(tableId: string, row: number, column: number): string {
  return `${tableId}:${row}:${column}`;
}

/** The Data Sheet: the schedule the RFQ asks insurers to quote on, and the proposal form's answers. */
export const SpecialtyDataSheetInputSchema = z
  .strictObject({
    /** The date quotes are needed by: required, as on Property. */
    dueDate: DateSchema('Enter the date quotes are needed by'),
    /** The policy period is required, new business and renewals alike (as on Property). */
    policyStart: DateSchema('Enter the start of the policy period'),
    policyEnd: DateSchema('Enter the end of the policy period'),
    /** The schedule's fields by key, as the product's format lists them. */
    fields: z
      .record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9]{0,40}$/), z.string().max(4000))
      .refine((fields) => Object.keys(fields).length <= 60, 'Too many fields'),
    items: z
      .array(SpecialtyItemSchema)
      .max(MAX_SPECIALTY_ITEMS, `Add at most ${MAX_SPECIALTY_ITEMS} items`),
    covers: z
      .array(SpecialtyLineSchema)
      .max(MAX_SPECIALTY_COVERS, `Add at most ${MAX_SPECIALTY_COVERS} covers`),
    excesses: z
      .array(SpecialtyLineSchema)
      .max(MAX_SPECIALTY_EXCESSES, `Add at most ${MAX_SPECIALTY_EXCESSES} excess lines`),
    conditions: z
      .array(SpecialtyConditionSchema)
      .max(MAX_SPECIALTY_CONDITIONS, `Add at most ${MAX_SPECIALTY_CONDITIONS} lines`),
    tables: z
      .array(SpecialtyTableSchema)
      .max(MAX_SPECIALTY_TABLES, `Add at most ${MAX_SPECIALTY_TABLES} tables`)
      .refine(uniqueIds, 'Each table once'),
    options: z
      .array(SpecialtyOptionSchema)
      .min(1, 'Keep at least one premium option')
      .max(MAX_SPECIALTY_OPTIONS, `Add at most ${MAX_SPECIALTY_OPTIONS} premium options`)
      .refine(uniqueIds, 'Each premium option once'),
    /** Leave the policy rate off the QCR (Marine). */
    hideRate: z.boolean(),
    notes: z
      .array(text(1000).min(1, 'Enter the note or remove it'))
      .max(MAX_SPECIALTY_NOTES, `Add at most ${MAX_SPECIALTY_NOTES} notes`),
    /** A renewal's or roll over's policy in force; null on new business. */
    existing: SpecialtyExistingPolicySchema.nullable(),
    /** The proposal form's answers (CAR / EAR, Event), by question. */
    answers: SpecialtyAnswersSchema,
    /** What the case prints on its documents. */
    print: PrintOptionsSchema.default(DEFAULT_PRINT_OPTIONS),
  })
  .superRefine((sheet, context) => {
    if (sheet.policyEnd <= sheet.policyStart) {
      context.addIssue({
        code: 'custom',
        path: ['policyEnd'],
        message: 'The policy must end after it starts',
      });
    }
    // Items, covers, excesses and conditions are answered by line id: one id per line, overall.
    const ids = [...sheet.items, ...sheet.covers, ...sheet.excesses, ...sheet.conditions].map(
      (row) => row.id,
    );
    if (new Set(ids).size !== ids.length) {
      context.addIssue({ code: 'custom', path: ['items'], message: 'Each line once' });
    }
    for (const [key, rows, noun] of [
      ['items', sheet.items, 'item'],
      ['covers', sheet.covers, 'cover'],
      ['excesses', sheet.excesses, 'excess line'],
    ] as const) {
      const labels = rows.map((row) => `${row.group ?? ''}|${row.label}`.toLowerCase());
      if (new Set(labels).size !== labels.length) {
        context.addIssue({ code: 'custom', path: [key], message: `Each ${noun} once` });
      }
    }
    sheet.tables.forEach((table, index) => {
      if (table.itemId && !sheet.items.some((item) => item.id === table.itemId)) {
        context.addIssue({
          code: 'custom',
          path: ['tables', index, 'itemId'],
          message: `The item ${table.title} totals into is no longer on the case`,
        });
      }
      if (table.valueColumn !== null && table.valueColumn >= table.columns.length) {
        context.addIssue({
          code: 'custom',
          path: ['tables', index, 'valueColumn'],
          message: `${table.title} has no such value column`,
        });
      }
    });
  });
export type SpecialtyDataSheetInput = z.infer<typeof SpecialtyDataSheetInputSchema>;

/** One premium an insurer quotes for an option. */
export const SpecialtyPremiumSchema = z.strictObject({
  optionId: RowIdSchema,
  /** The policy rate in percent (Marine). */
  rate: RateSchema.nullable(),
  /** Net premium, GST excluded; null where it was not quoted. */
  netPremium: AmountSchema.nullable(),
  /** Stamp duty (Marine, usually ₹1), added after GST. */
  stampDuty: AmountSchema.nullable(),
  /** Instalments payable (CAR / EAR): 1st at inception, then by the month given. */
  installments: z
    .array(z.string().trim().max(200))
    .max(MAX_SPECIALTY_INSTALLMENTS, `Add at most ${MAX_SPECIALTY_INSTALLMENTS} instalments`),
});
export type SpecialtyPremium = z.infer<typeof SpecialtyPremiumSchema>;

export const SpecialtyQuoteInputSchema = z.strictObject({
  insurerId: ObjectIdSchema,
  /** "Cheque / payment in favour of". */
  paymentInFavourOf: optionalText(300),
  premiums: z.array(SpecialtyPremiumSchema).max(MAX_SPECIALTY_OPTIONS),
  /** The insurer's answer to each item, cover and excess line, by line id. */
  responses: z
    .record(RowIdSchema, z.string().trim().max(600, 'This answer is too long'))
    .refine(
      (responses) =>
        Object.keys(responses).length <=
        MAX_SPECIALTY_ITEMS + MAX_SPECIALTY_COVERS + MAX_SPECIALTY_EXCESSES,
      'Too many answers',
    ),
  /** The warranties, exclusions and clauses the insurer accepts (ticked), by id. */
  accepted: z
    .array(RowIdSchema)
    .max(MAX_SPECIALTY_CONDITIONS)
    .refine((ids) => new Set(ids).size === ids.length, 'Each line once'),
  /** Lines of the insurer's own quote, added to its column of the QCR and placement slip. */
  extraConditions: z
    .array(text(3000).min(1, 'Enter the wording or remove it'))
    .max(MAX_SPECIALTY_EXTRA_CONDITIONS, `Add at most ${MAX_SPECIALTY_EXTRA_CONDITIONS} lines`),
});
export type SpecialtyQuoteInput = z.infer<typeof SpecialtyQuoteInputSchema>;

export const SpecialtyQuotesInputSchema = z
  .strictObject({
    quotes: z
      .array(SpecialtyQuoteInputSchema)
      .max(MAX_SPECIALTY_QUOTES, `Add at most ${MAX_SPECIALTY_QUOTES} insurers`),
    recommendedInsurerId: ObjectIdSchema.nullable(),
    remarks: optionalText(2000),
  })
  .refine((input) => new Set(input.quotes.map((q) => q.insurerId)).size === input.quotes.length, {
    path: ['quotes'],
    message: 'Each insurer once',
  })
  .refine(
    (input) =>
      input.recommendedInsurerId === null ||
      input.quotes.some((quote) => quote.insurerId === input.recommendedInsurerId),
    { path: ['recommendedInsurerId'], message: 'Recommend one of the insurers quoted' },
  );
export type SpecialtyQuotesInput = z.infer<typeof SpecialtyQuotesInputSchema>;

export const CreateSpecialtyCaseRequestSchema = z
  .strictObject({
    product: SpecialtyProductSchema,
    clientId: ObjectIdSchema,
    type: z.enum(SPECIALTY_TYPES, { error: 'Choose new business, renewal or roll over' }),
    dueDate: DateSchema('Enter the date quotes are needed by'),
    policyStart: DateSchema('Enter the start of the policy period'),
    policyEnd: DateSchema('Enter the end of the policy period'),
    /** The staff member who works on the case; the creator when left out. */
    ownerId: ObjectIdSchema.optional(),
  })
  .refine((input) => input.policyEnd > input.policyStart, {
    path: ['policyEnd'],
    message: 'The policy must end after it starts',
  })
  .refine((input) => input.type === 'NEW' || SPECIALTY_FEATURES[input.product].renewals, {
    path: ['type'],
    message: 'This policy is always new business',
  });
export type CreateSpecialtyCaseRequest = z.output<typeof CreateSpecialtyCaseRequestSchema>;
export type CreateSpecialtyCaseFormValues = z.input<typeof CreateSpecialtyCaseRequestSchema>;

export const SpecialtyCaseIdParamsSchema = z.strictObject({ id: ObjectIdSchema });
export const SpecialtyProductParamsSchema = z.strictObject({ product: SpecialtyProductSchema });
export const SpecialtyListQuerySchema = z.strictObject({
  product: SpecialtyProductSchema.optional(),
  line: z.enum(SPECIALTY_LINES).optional(),
});

/** Staff a case can be assigned to: those who may edit these cases. */
export const SpecialtyOwnersResponseSchema = z.object({
  items: z.array(z.object({ id: ObjectIdSchema, name: z.string(), email: z.string() })),
});
export type SpecialtyOwnersResponse = z.infer<typeof SpecialtyOwnersResponseSchema>;

export const SPECIALTY_DOCUMENT_KINDS = ['data-sheet', 'rfq', 'qcr', 'placement-slip'] as const;
export type SpecialtyDocumentKind = (typeof SPECIALTY_DOCUMENT_KINDS)[number];
export const SPECIALTY_DOCUMENT_LABELS: Record<SpecialtyDocumentKind, string> = {
  'data-sheet': 'Data Sheet',
  rfq: 'RFQ',
  qcr: 'Quote comparison (QCR)',
  'placement-slip': 'Placement slip',
};
export const SpecialtyDocumentParamsSchema = z.strictObject({
  id: ObjectIdSchema,
  kind: z.enum(SPECIALTY_DOCUMENT_KINDS),
});
export const SpecialtyDocumentQuerySchema = z.strictObject({
  format: z.enum(['xlsx', 'pdf']).default('pdf'),
  /** An earlier version of the Data Sheet (data-sheet only); the current one when left out. */
  version: z.coerce.number().int().min(1).optional(),
});

/**
 * The steps of a case, as on Property: the Data Sheet, the RFQ to insurers, their quotes, the
 * QCR with the recommendation, the placement slip and placed (the policy number recorded).
 */
export const SPECIALTY_STAGES = [
  'DATA_SHEET',
  'RFQ',
  'QUOTES',
  'QCR',
  'PLACEMENT_SLIP',
  'PLACED',
] as const;
export type SpecialtyStage = (typeof SPECIALTY_STAGES)[number];
export const SPECIALTY_STAGE_LABELS: Record<SpecialtyStage, string> = {
  DATA_SHEET: 'Data Sheet',
  RFQ: 'RFQ',
  QUOTES: 'Quotes',
  QCR: 'QCR',
  PLACEMENT_SLIP: 'Placement slip',
  PLACED: 'Placed',
};

export const SpecialtyRfqInputSchema = z
  .strictObject({
    insurers: z
      .array(
        z.strictObject({
          insurerId: ObjectIdSchema,
          sentOn: z.iso.date({ error: 'Enter the date as YYYY-MM-DD' }).nullable(),
        }),
      )
      .max(MAX_SPECIALTY_QUOTES, `Choose at most ${MAX_SPECIALTY_QUOTES} insurers`),
  })
  .refine(
    (input) => new Set(input.insurers.map((item) => item.insurerId)).size === input.insurers.length,
    { path: ['insurers'], message: 'Each insurer once' },
  );
export type SpecialtyRfqInput = z.infer<typeof SpecialtyRfqInputSchema>;

/** The insurer and premium option placed; the policy number once issued places the case. */
export const SpecialtyPlacementInputSchema = z
  .strictObject({
    insurerId: ObjectIdSchema,
    optionId: RowIdSchema,
    policyNumber: optionalText(100),
    policyStart: z.iso.date({ error: 'Enter the date as YYYY-MM-DD' }).nullable(),
    policyEnd: z.iso.date({ error: 'Enter the date as YYYY-MM-DD' }).nullable(),
  })
  .refine(
    (input) => !input.policyStart || !input.policyEnd || input.policyEnd > input.policyStart,
    { path: ['policyEnd'], message: 'The policy must end after it starts' },
  );
export type SpecialtyPlacementInput = z.infer<typeof SpecialtyPlacementInputSchema>;

const PremiumFiguresSchema = z.object({
  netPremium: z.string(),
  gst: z.string(),
  stampDuty: z.string(),
  totalPremium: z.string(),
});
export type SpecialtyPremiumFigures = z.infer<typeof PremiumFiguresSchema>;

export const SpecialtyCaseSchema = z.object({
  id: ObjectIdSchema,
  reference: z.string(),
  product: SpecialtyProductSchema,
  type: z.enum(SPECIALTY_TYPES),
  client: z.object({
    id: ObjectIdSchema,
    name: z.string(),
    gstin: z.string().nullable(),
    address: z.string(),
    city: z.string(),
    natureOfBusiness: z.string().nullable(),
  }),
  gstRatePercent: z.string(),
  dueDate: z.iso.date(),
  policyStart: z.iso.date(),
  policyEnd: z.iso.date(),
  fields: z.record(z.string(), z.string()),
  items: z.array(SpecialtyItemSchema),
  covers: z.array(SpecialtyLineSchema),
  excesses: z.array(SpecialtyLineSchema),
  conditions: z.array(SpecialtyConditionSchema),
  tables: z.array(SpecialtyTableSchema),
  options: z.array(SpecialtyOptionSchema),
  hideRate: z.boolean(),
  notes: z.array(z.string()),
  existing: SpecialtyExistingPolicySchema.nullable(),
  answers: z.record(z.string(), z.string()),
  /** The total sum insured: the proposed sums of the items counted in it. */
  totalSumInsured: z.string(),
  quotes: z.array(
    z.object({
      insurerId: ObjectIdSchema,
      insurerName: z.string(),
      paymentInFavourOf: z.string().nullable(),
      premiums: z.array(SpecialtyPremiumSchema),
      responses: z.record(z.string(), z.string()),
      accepted: z.array(z.string()),
      extraConditions: z.array(z.string()),
    }),
  ),
  recommendedInsurerId: ObjectIdSchema.nullable(),
  remarks: z.string().nullable(),
  stage: z.enum(SPECIALTY_STAGES),
  /** The policy is placed: the Data Sheet no longer changes. */
  locked: z.boolean(),
  /** The Data Sheet's version: one more each time it changes after its RFQ has gone out. */
  dataSheetVersion: z.number().int().min(1),
  /** What the case prints on its documents. */
  print: PrintOptionsSchema,
  rfqInsurers: z.array(
    z.object({
      insurerId: ObjectIdSchema,
      insurerName: z.string(),
      sentOn: z.iso.date().nullable(),
    }),
  ),
  placement: z
    .object({
      insurerId: ObjectIdSchema,
      insurerName: z.string(),
      optionId: z.string(),
      optionLabel: z.string(),
      premium: PremiumFiguresSchema.nullable(),
      paymentInFavourOf: z.string().nullable(),
      policyNumber: z.string().nullable(),
      policyStart: z.iso.date().nullable(),
      policyEnd: z.iso.date().nullable(),
      updatedAt: IsoDateTimeSchema,
    })
    .nullable(),
  missing: z.array(z.string()),
  owner: z.object({ id: ObjectIdSchema, name: z.string() }),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type SpecialtyCase = z.infer<typeof SpecialtyCaseSchema>;

export const SpecialtyCaseSummarySchema = z.object({
  id: ObjectIdSchema,
  reference: z.string(),
  product: SpecialtyProductSchema,
  type: z.enum(SPECIALTY_TYPES),
  stage: z.enum(SPECIALTY_STAGES),
  clientName: z.string(),
  dueDate: z.iso.date(),
  policyStart: z.iso.date(),
  policyEnd: z.iso.date(),
  totalSumInsured: z.string(),
  insurers: z.number(),
  ready: z.boolean(),
  updatedAt: IsoDateTimeSchema,
});
export type SpecialtyCaseSummary = z.infer<typeof SpecialtyCaseSummarySchema>;
export const SpecialtyCaseListSchema = z.object({ items: z.array(SpecialtyCaseSummarySchema) });

/** A proposal form (CAR / EAR, Event): headings, notes, questions and tables, in order. */
export const SpecialtyQuestionnaireItemSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('heading'), text: z.string() }),
  z.object({ kind: z.literal('note'), text: z.string() }),
  z.object({ kind: z.literal('sign'), text: z.string() }),
  z.object({
    kind: z.literal('question'),
    id: z.string(),
    text: z.string(),
    prefill: z.enum(['insured', 'business', 'period', 'address']).optional(),
  }),
  z.object({
    kind: z.literal('table'),
    id: z.string(),
    columns: z.array(z.string()),
    rows: z.array(z.string().nullable()),
  }),
]);
export type SpecialtyQuestionnaireItem = z.infer<typeof SpecialtyQuestionnaireItemSchema>;
export const SpecialtyQuestionnaireFormSchema = z.object({
  key: z.string(),
  title: z.string(),
  items: z.array(SpecialtyQuestionnaireItemSchema),
});
export type SpecialtyQuestionnaireForm = z.infer<typeof SpecialtyQuestionnaireFormSchema>;

/**
 * A product's client format: its schedule fields, the lists a new case starts from, the proposal
 * form, the items Marine STOP works out from sales, and the add-on master's covers for it.
 */
export const SpecialtyTemplateSchema = z.object({
  product: SpecialtyProductSchema,
  fields: z.array(SpecialtyFieldDefSchema),
  questionnaire: z.array(SpecialtyQuestionnaireFormSchema),
  items: z.array(SpecialtyItemSchema),
  covers: z.array(SpecialtyLineSchema),
  excesses: z.array(SpecialtyLineSchema),
  conditions: z.array(SpecialtyConditionSchema),
  tables: z.array(SpecialtyTableSchema),
  options: z.array(SpecialtyOptionSchema),
  notes: z.array(z.string()),
  /** Items worked out as a percentage of others (STOP's purchases from its sales). */
  estimates: z.array(
    z.object({ itemId: z.string(), percent: z.number(), of: z.array(z.string()) }),
  ),
  masterAddons: z.array(z.string()),
});
export type SpecialtyTemplate = z.infer<typeof SpecialtyTemplateSchema>;

// ---------------------------------------------------------------------------------------------
// Figures.

/** A sum of whole-rupee strings, exactly (anything else is skipped). */
export function specialtySum(values: readonly (string | null | undefined)[]): string {
  return values
    .reduce((sum, value) => (value && /^\d+$/.test(value) ? sum + BigInt(value) : sum), 0n)
    .toString();
}

/** The total sum insured: the proposed sums of the items counted in it. */
export function specialtyTotalSumInsured(items: readonly SpecialtyItem[]): string {
  return specialtySum(items.filter((item) => item.inTotal).map((item) => item.proposed));
}

/** The existing total sum insured, as the items carry it. */
export function specialtyExistingTotal(items: readonly SpecialtyItem[]): string {
  return specialtySum(items.filter((item) => item.inTotal).map((item) => item.existing));
}

/** A table's total of its value column, whole rupees (digits, commas and ₹ ignored). */
export function specialtyTableTotal(table: Pick<SpecialtyTable, 'rows' | 'valueColumn'>): string {
  if (table.valueColumn === null) return '0';
  return specialtySum(
    table.rows.map((row) => {
      const value = (row[table.valueColumn!] ?? '').replace(/[,\s₹]/g, '').replace(/\.\d*$/, '');
      return /^\d{1,15}$/.test(value) ? value : null;
    }),
  );
}

/**
 * The net premium from a policy rate: total sum insured × rate / 100, to the paisa (rounded half
 * up), as Marine quotes it.
 */
export function specialtyRatePremium(totalSumInsured: string, rate: string): string {
  const [whole = '0', fraction = ''] = rate.split('.');
  const scale = 10n ** BigInt(fraction.length);
  const rateUnits = BigInt(whole) * scale + BigInt(fraction || '0');
  // paise = TSI × 100 × rate / 100 = TSI × rateUnits / scale
  const numerator = BigInt(totalSumInsured || '0') * rateUnits * 100n;
  const denominator = scale * 100n;
  const paise = (numerator * 2n + denominator) / (denominator * 2n);
  const rupees = paise / 100n;
  const rest = (paise % 100n).toString().padStart(2, '0');
  return `${rupees}.${rest}`;
}

/** Net premium, GST at the case's rate (to the paisa), stamp duty and the total. */
export function specialtyPremium(
  netPremium: string,
  gstRatePercent: string,
  stampDuty: string | null = null,
): SpecialtyPremiumFigures {
  const figures = ebPremium(netPremium, gstRatePercent);
  const duty = sumMoney([stampDuty ?? '0']);
  return {
    netPremium: figures.basePremium,
    gst: figures.gst,
    stampDuty: duty,
    totalPremium: sumMoney([figures.totalPremium, duty]),
  };
}

/** A percentage of a sum, to the rupee (an item's sum insured as "10% of TSI"). */
export function specialtyPercentOf(amount: string, percent: number): string {
  return percentOfSumInsured(amount || '0', String(percent));
}

/** An insurer's quote for an option, or null. */
export function specialtyQuotedPremium(
  quote: { premiums: readonly SpecialtyPremium[] },
  optionId: string,
): SpecialtyPremium | null {
  const premium = quote.premiums.find((item) => item.optionId === optionId);
  return premium?.netPremium ? premium : null;
}

/** The insurer with the lowest total for an option, when two or more quoted it. */
export function specialtyLowestInsurer(
  quotes: readonly { insurerId: string; premiums: readonly SpecialtyPremium[] }[],
  optionId: string,
  gstRatePercent: string,
): string | null {
  const quoted = quotes.flatMap((quote) => {
    const premium = specialtyQuotedPremium(quote, optionId);
    return premium
      ? [
          {
            insurerId: quote.insurerId,
            total: specialtyPremium(premium.netPremium!, gstRatePercent, premium.stampDuty)
              .totalPremium,
          },
        ]
      : [];
  });
  if (quoted.length < 2) return null;
  return quoted.reduce((best, item) => (compareDecimal(item.total, best.total) < 0 ? item : best))
    .insurerId;
}

/** What the Data Sheet still needs before the RFQ goes out. */
export function specialtyMissing(
  type: SpecialtyType,
  fieldDefs: readonly SpecialtyFieldDef[],
  sheet: Pick<SpecialtyDataSheetInput, 'fields' | 'items' | 'existing'>,
): string[] {
  const missing: string[] = [];
  for (const field of fieldDefs) {
    if (field.required && !sheet.fields[field.key]?.trim()) {
      missing.push(`Enter the ${field.label.replace(/:$/, '').toLowerCase()}`);
    }
  }
  if (
    sheet.items.length > 0 &&
    !sheet.items.some((item) => item.proposed && item.proposed !== '0')
  ) {
    missing.push('Enter a proposed sum insured');
  }
  if (type !== 'NEW' && !sheet.existing?.insurer) {
    missing.push('Enter the expiring policy’s insurer');
  }
  return missing;
}

export function specialtyStage(record: {
  missing: readonly string[];
  rfqSent: boolean;
  quoted: boolean;
  recommended: boolean;
  placement: { policyNumber: string | null } | null;
}): SpecialtyStage {
  if (record.placement?.policyNumber) return 'PLACED';
  if (record.placement) return 'PLACEMENT_SLIP';
  if (record.recommended) return 'QCR';
  if (record.quoted) return 'QUOTES';
  if (record.rfqSent) return 'RFQ';
  return record.missing.length === 0 ? 'RFQ' : 'DATA_SHEET';
}

/**
 * A cover's sum insured worked out from its basis, where the format states it against the total
 * sum insured (CPM's "10% of TSI", Custom Duty's "25% of custom duty value"); null otherwise.
 */
export function specialtyBasisAmount(
  product: SpecialtyProduct,
  basis: string | null,
  totalSumInsured: string,
): string | null {
  if (!basis || totalSumInsured === '0') return null;
  if (product !== 'CPM' && product !== 'CUSTOM_DUTY') return null;
  const text = basis.trim().toLowerCase();
  const percent = /^(\d{1,3}(?:\.\d{1,2})?)\s*% of (tsi|total sum insured|custom duty value)$/.exec(
    text,
  );
  if (percent) return specialtyPercentOf(totalSumInsured, Number(percent[1]));
  if (/^(same as custom duty value|total sum insured)$/.test(text)) return totalSumInsured;
  return null;
}
