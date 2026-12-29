import { z } from 'zod';
import type { AddonList } from './addon-lists.ts';
import { IsoDateTimeSchema, ObjectIdSchema } from './common.ts';
import { compareDecimal, ebPremium } from './eb-money.ts';
import { DEFAULT_PRINT_OPTIONS, PrintOptionsSchema } from './print-options.ts';

// The liability lines in the client's formats (new-implementation/*.xlsx, Dec 2026): Public
// Liability, Product Liability, Commercial General Liability, Directors & Officers, Professional
// Indemnity, Errors & Omissions and Cyber & Crime. Each workbook has a Data Sheet (the proposal
// form the insured fills), an RFQ and a QCR. A case runs as a Property (Fire) case does: the
// policy period and the date quotes are needed by are required, the RFQ goes to insurers, their
// quotes are compared on the QCR and the recommended insurer is placed (no client approval step).
// The RFQ's lists (limit options, deductibles, coverages and add-ons, exclusions, subjectivities)
// start from the client's format and are added to or trimmed per case, on the go.

export const LIABILITY_PRODUCTS = [
  'PUBLIC',
  'PRODUCT',
  'CGL',
  'DNO',
  'PI',
  'ENO',
  'CYBER',
] as const;
export const LiabilityProductSchema = z.enum(LIABILITY_PRODUCTS, { error: 'Choose the policy' });
export type LiabilityProduct = (typeof LIABILITY_PRODUCTS)[number];

export const LIABILITY_PRODUCT_LABELS: Record<LiabilityProduct, string> = {
  PUBLIC: 'Public Liability',
  PRODUCT: 'Product Liability',
  CGL: 'Commercial General Liability (CGL)',
  DNO: 'Directors & Officers (D&O)',
  PI: 'Professional Indemnity (PI)',
  ENO: 'Errors & Omissions (E&O)',
  CYBER: 'Cyber & Crime',
};

/** The "Policy Type" line of the client's RFQ and QCR. */
export const LIABILITY_POLICY_TYPES: Record<LiabilityProduct, string> = {
  PUBLIC: 'PUBLIC LIABILITY INSURANCE',
  PRODUCT: 'PRODUCT LIABILITY INSURANCE',
  CGL: 'COMMERCIAL GENERAL LIABILITY (CGL) INSURANCE',
  DNO: 'DIRECTOR’S & OFFICER’S (D&O) LIABILITY INSURANCE',
  PI: 'PROFESSIONAL INDEMNITY (PI) / PROFESSIONAL LIABILITY (PL) INSURANCE',
  ENO: 'ERROR & OMISSION (E&O) INSURANCE',
  CYBER: 'CYBER & CRIME INSURANCE',
};

/** In page addresses: /liability?product=cgl. */
export const LIABILITY_PRODUCT_SLUGS: Record<LiabilityProduct, string> = {
  PUBLIC: 'public',
  PRODUCT: 'product',
  CGL: 'cgl',
  DNO: 'd-and-o',
  PI: 'pi',
  ENO: 'e-and-o',
  CYBER: 'cyber',
};

export function liabilityProductOfSlug(slug: string | null | undefined): LiabilityProduct | null {
  return LIABILITY_PRODUCTS.find((product) => LIABILITY_PRODUCT_SLUGS[product] === slug) ?? null;
}

/** Each product's yearly reference series: CGL-2026-0001. */
export const LIABILITY_REFERENCE_PREFIXES: Record<LiabilityProduct, string> = {
  PUBLIC: 'PUB',
  PRODUCT: 'PRL',
  CGL: 'CGL',
  DNO: 'DNO',
  PI: 'PI',
  ENO: 'EO',
  CYBER: 'CYB',
};

/** The add-on master list each product's covers are picked from, beside the client's format. */
export const LIABILITY_ADDON_LISTS: Record<LiabilityProduct, AddonList> = {
  PUBLIC: 'PUBLIC_LIABILITY',
  PRODUCT: 'PRODUCT_LIABILITY',
  CGL: 'CGL',
  DNO: 'D_AND_O',
  PI: 'PROFESSIONAL_INDEMNITY',
  ENO: 'E_AND_O',
  CYBER: 'CYBER_CRIME',
};

/** "Limit of Liability (LOL)", or "Limit of Indemnity (LOI)" on Professional Indemnity. */
export function liabilityLimitWord(product: LiabilityProduct): string {
  return product === 'PI' ? 'Limit of Indemnity (LOI)' : 'Limit of Liability (LOL)';
}

/** What a product's Data Sheet asks beyond the common fields. */
export const LIABILITY_FEATURES: Record<
  LiabilityProduct,
  { riskLocations: boolean; lifts: boolean }
> = {
  PUBLIC: { riskLocations: true, lifts: true },
  PRODUCT: { riskLocations: false, lifts: false },
  CGL: { riskLocations: false, lifts: false },
  DNO: { riskLocations: false, lifts: false },
  PI: { riskLocations: false, lifts: false },
  ENO: { riskLocations: false, lifts: false },
  CYBER: { riskLocations: false, lifts: false },
};

export const LIABILITY_TYPES = ['NEW', 'RENEWAL', 'ROLLOVER'] as const;
export type LiabilityType = (typeof LIABILITY_TYPES)[number];
export const LIABILITY_TYPE_LABELS: Record<LiabilityType, string> = {
  NEW: 'New business',
  RENEWAL: 'Renewal',
  ROLLOVER: 'Roll over',
};

export const MAX_LIABILITY_OPTIONS = 5;
export const MAX_LIABILITY_VARIANTS = 4;
export const MAX_LIABILITY_DEDUCTIBLES = 60;
export const MAX_LIABILITY_COVERAGES = 200;
export const MAX_LIABILITY_EXCLUSIONS = 80;
export const MAX_LIABILITY_SUBJECTIVITIES = 30;
export const MAX_LIABILITY_RISK_LOCATIONS = 20;
export const MAX_LIABILITY_LIFTS = 50;
export const MAX_LIABILITY_QUOTES = 10;
export const MAX_LIABILITY_ANSWERS = 3000;

/** Short answers the screens offer for a coverage, deductible or exclusion line. */
export const LIABILITY_STATUS_SUGGESTIONS = [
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
/** Rupees with up to two decimals (a premium). */
const AmountSchema = z
  .string()
  .regex(/^\d{1,13}(\.\d{1,2})?$/, 'Enter an amount in rupees, for example 14891.60');
const DateSchema = (message: string) => z.iso.date({ error: message });

const uniqueIds = (rows: readonly { id: string }[]) =>
  new Set(rows.map((row) => row.id)).size === rows.length;
const distinctText = (rows: readonly string[]) =>
  new Set(rows.map((row) => row.toLowerCase())).size === rows.length;

/** A limit option the insurers quote on ("Option-1: Limit of Liability – AOA : AOY"). */
export const LiabilityOptionSchema = z.strictObject({
  id: RowIdSchema,
  label: text(200).min(1, 'Name the option'),
  /** The limit asked for; null while it is still to be decided. */
  limit: RupeesSchema.nullable(),
});
export type LiabilityOption = z.infer<typeof LiabilityOptionSchema>;

/** A premium line within each option: with or without Product Recall, Guarantee and Loss. */
export const LiabilityVariantSchema = z.strictObject({
  id: RowIdSchema,
  label: text(300).min(1, 'Describe the premium line'),
});
export type LiabilityVariant = z.infer<typeof LiabilityVariantSchema>;

/**
 * A line of the RFQ's deductibles, coverages (add-ons, extensions, clauses) or exclusions: what
 * the policy in force has (Existing) and what is asked for (Proposed). Insurers answer each line.
 */
export const LiabilityTermSchema = z.strictObject({
  id: RowIdSchema,
  /** A sub-heading the line is printed under (Cyber's First Party Cover, Crime Insurance...). */
  group: optionalText(150),
  label: text(600).min(1, 'Describe the line or remove it'),
  existing: optionalText(300),
  proposed: optionalText(300),
});
export type LiabilityTerm = z.infer<typeof LiabilityTermSchema>;

/** Public Liability's lift details, one per lift installation. */
export const LiabilityLiftSchema = z.strictObject({
  id: RowIdSchema,
  location: optionalText(300),
  count: optionalText(20),
  make: optionalText(150),
  serialNo: optionalText(150),
  yearOfMake: optionalText(20),
  persons: optionalText(20),
  capacity: optionalText(50),
});
export type LiabilityLift = z.infer<typeof LiabilityLiftSchema>;

/** The policy in force on a renewal or roll over ("Expiring policy details"). */
export const LiabilityExistingPolicySchema = z.strictObject({
  policyNumber: optionalText(100),
  insurer: optionalText(200),
  limit: RupeesSchema.nullable(),
  netPremium: AmountSchema.nullable(),
  claims: optionalText(1000),
  changes: optionalText(1000),
});
export type LiabilityExistingPolicy = z.infer<typeof LiabilityExistingPolicySchema>;

/** A questionnaire answer's key: a question's id, or a table's id with row and column. */
export const LIABILITY_ANSWER_KEY = /^[qt][0-9a-f]{7}(_\d{1,2})?(:\d{1,2}:\d{1,2})?$/;
export const LiabilityAnswersSchema = z
  .record(
    z.string().regex(LIABILITY_ANSWER_KEY, 'Unknown question'),
    z.string().max(2000, 'This answer is too long'),
  )
  .refine((answers) => Object.keys(answers).length <= MAX_LIABILITY_ANSWERS, 'Too many answers');
export type LiabilityAnswers = z.infer<typeof LiabilityAnswersSchema>;

/** The answer key of a table cell. */
export function liabilityCellKey(tableId: string, row: number, column: number): string {
  return `${tableId}:${row}:${column}`;
}

/** The Data Sheet: what the RFQ asks the insurers to quote, and the proposal form's answers. */
export const LiabilityDataSheetInputSchema = z
  .strictObject({
    /** The date quotes are needed by: required, as on Property. */
    dueDate: DateSchema('Enter the date quotes are needed by'),
    /** The policy period is required, new business and renewals alike (as on Property). */
    policyStart: DateSchema('Enter the start of the policy period'),
    policyEnd: DateSchema('Enter the end of the policy period'),
    natureOfBusiness: optionalText(500),
    website: optionalText(300),
    riskLocations: z
      .array(text(500).min(1, 'Enter the risk location or remove it'))
      .max(MAX_LIABILITY_RISK_LOCATIONS, `Add at most ${MAX_LIABILITY_RISK_LOCATIONS} locations`)
      .refine(distinctText, 'Each risk location once'),
    options: z
      .array(LiabilityOptionSchema)
      .min(1, 'Keep at least one limit option')
      .max(MAX_LIABILITY_OPTIONS, `Add at most ${MAX_LIABILITY_OPTIONS} options`)
      .refine(uniqueIds, 'Each option once'),
    variants: z
      .array(LiabilityVariantSchema)
      .max(MAX_LIABILITY_VARIANTS, `Add at most ${MAX_LIABILITY_VARIANTS} premium lines`)
      .refine(uniqueIds, 'Each premium line once'),
    deductibles: z
      .array(LiabilityTermSchema)
      .max(MAX_LIABILITY_DEDUCTIBLES, `Add at most ${MAX_LIABILITY_DEDUCTIBLES} deductibles`),
    coverages: z
      .array(LiabilityTermSchema)
      .max(MAX_LIABILITY_COVERAGES, `Add at most ${MAX_LIABILITY_COVERAGES} coverages`),
    exclusions: z
      .array(LiabilityTermSchema)
      .max(MAX_LIABILITY_EXCLUSIONS, `Add at most ${MAX_LIABILITY_EXCLUSIONS} exclusions`),
    subjectivities: z
      .array(text(1000).min(1, 'Enter the subjectivity or remove it'))
      .max(
        MAX_LIABILITY_SUBJECTIVITIES,
        `Add at most ${MAX_LIABILITY_SUBJECTIVITIES} subjectivities`,
      )
      .refine(distinctText, 'Each subjectivity once'),
    lifts: z
      .array(LiabilityLiftSchema)
      .max(MAX_LIABILITY_LIFTS, `Add at most ${MAX_LIABILITY_LIFTS} lifts`)
      .refine(uniqueIds, 'Each lift once'),
    /** A renewal's or roll over's policy in force; null on new business. */
    existing: LiabilityExistingPolicySchema.nullable(),
    /** The proposal form's answers (the workbook's Data Sheet), by question. */
    answers: LiabilityAnswersSchema,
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
    // Deductibles, coverages and exclusions are answered by line id: one id per line, overall.
    const ids = [...sheet.deductibles, ...sheet.coverages, ...sheet.exclusions].map(
      (row) => row.id,
    );
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        path: ['coverages'],
        message: 'Each deductible, coverage and exclusion line once',
      });
    }
    for (const [key, rows, noun] of [
      ['deductibles', sheet.deductibles, 'deductible'],
      ['coverages', sheet.coverages, 'coverage'],
      ['exclusions', sheet.exclusions, 'exclusion'],
    ] as const) {
      const labels = rows.map((row) => `${row.group ?? ''}|${row.label}`.toLowerCase());
      if (new Set(labels).size !== labels.length) {
        context.addIssue({ code: 'custom', path: [key], message: `Each ${noun} once` });
      }
    }
  });
export type LiabilityDataSheetInput = z.infer<typeof LiabilityDataSheetInputSchema>;

/** One premium an insurer quotes: for an option, and a premium line when the case has them. */
export const LiabilityPremiumSchema = z.strictObject({
  optionId: RowIdSchema,
  variantId: RowIdSchema.nullable(),
  /** Net premium, GST excluded; null where it was not quoted. */
  netPremium: AmountSchema.nullable(),
});
export type LiabilityPremium = z.infer<typeof LiabilityPremiumSchema>;

export const LiabilityQuoteInputSchema = z.strictObject({
  insurerId: ObjectIdSchema,
  /** "Cheque / payment in favour of". */
  paymentInFavourOf: optionalText(300),
  premiums: z
    .array(LiabilityPremiumSchema)
    .max(MAX_LIABILITY_OPTIONS * (MAX_LIABILITY_VARIANTS + 1)),
  /** The insurer's answer to each deductible, coverage and exclusion line, by line id. */
  responses: z
    .record(RowIdSchema, z.string().trim().max(300, 'This answer is too long'))
    .refine(
      (responses) =>
        Object.keys(responses).length <=
        MAX_LIABILITY_DEDUCTIBLES + MAX_LIABILITY_COVERAGES + MAX_LIABILITY_EXCLUSIONS,
      'Too many answers',
    ),
});
export type LiabilityQuoteInput = z.infer<typeof LiabilityQuoteInputSchema>;

export const LiabilityQuotesInputSchema = z
  .strictObject({
    quotes: z
      .array(LiabilityQuoteInputSchema)
      .max(MAX_LIABILITY_QUOTES, `Add at most ${MAX_LIABILITY_QUOTES} insurers`),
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
export type LiabilityQuotesInput = z.infer<typeof LiabilityQuotesInputSchema>;

export const CreateLiabilityCaseRequestSchema = z
  .strictObject({
    product: LiabilityProductSchema,
    clientId: ObjectIdSchema,
    type: z.enum(LIABILITY_TYPES, { error: 'Choose new business, renewal or roll over' }),
    dueDate: DateSchema('Enter the date quotes are needed by'),
    policyStart: DateSchema('Enter the start of the policy period'),
    policyEnd: DateSchema('Enter the end of the policy period'),
    /** The staff member who works on the case; the creator when left out. */
    ownerId: ObjectIdSchema.optional(),
    /** Public Liability's risk locations, as the client's locations were ticked (as on Property). */
    riskLocations: z
      .array(text(500).min(1))
      .max(MAX_LIABILITY_RISK_LOCATIONS, `Add at most ${MAX_LIABILITY_RISK_LOCATIONS} locations`)
      .refine(distinctText, 'Each risk location once')
      .default([]),
  })
  .refine((input) => input.policyEnd > input.policyStart, {
    path: ['policyEnd'],
    message: 'The policy must end after it starts',
  });
export type CreateLiabilityCaseRequest = z.output<typeof CreateLiabilityCaseRequestSchema>;
export type CreateLiabilityCaseFormValues = z.input<typeof CreateLiabilityCaseRequestSchema>;

/** Staff a liability case can be assigned to: those who may edit liability cases. */
export const LiabilityOwnersResponseSchema = z.object({
  items: z.array(z.object({ id: ObjectIdSchema, name: z.string(), email: z.string() })),
});
export type LiabilityOwnersResponse = z.infer<typeof LiabilityOwnersResponseSchema>;

export const LiabilityCaseIdParamsSchema = z.strictObject({ id: ObjectIdSchema });
export const LiabilityProductParamsSchema = z.strictObject({ product: LiabilityProductSchema });
export const LiabilityListQuerySchema = z.strictObject({
  product: LiabilityProductSchema.optional(),
});

export const LIABILITY_DOCUMENT_KINDS = ['data-sheet', 'rfq', 'qcr', 'placement-slip'] as const;
export type LiabilityDocumentKind = (typeof LIABILITY_DOCUMENT_KINDS)[number];
export const LIABILITY_DOCUMENT_LABELS: Record<LiabilityDocumentKind, string> = {
  'data-sheet': 'Data Sheet',
  rfq: 'RFQ',
  qcr: 'Quote comparison (QCR)',
  'placement-slip': 'Placement slip',
};
export const LiabilityDocumentParamsSchema = z.strictObject({
  id: ObjectIdSchema,
  kind: z.enum(LIABILITY_DOCUMENT_KINDS),
});
export const LiabilityDocumentQuerySchema = z.strictObject({
  format: z.enum(['xlsx', 'pdf']).default('pdf'),
  /** An earlier version of the Data Sheet (data-sheet only); the current one when left out. */
  version: z.coerce.number().int().min(1).optional(),
});

/**
 * The stages of a case, as on the other lines: each is reached by the work itself. The Data Sheet
 * is complete; the RFQ has gone to an insurer; an insurer has quoted; the QCR recommends one; the
 * recommended insurer's quote is chosen for the placement slip; the policy number is recorded.
 */
export const LIABILITY_STAGES = [
  'DATA_SHEET',
  'RFQ',
  'QUOTES',
  'QCR',
  'PLACEMENT_SLIP',
  'PLACED',
] as const;
export type LiabilityStage = (typeof LIABILITY_STAGES)[number];
export const LIABILITY_STAGE_LABELS: Record<LiabilityStage, string> = {
  DATA_SHEET: 'Data Sheet',
  RFQ: 'RFQ',
  QUOTES: 'Quotes',
  QCR: 'QCR',
  PLACEMENT_SLIP: 'Placement slip',
  PLACED: 'Placed',
};

/** The insurers the RFQ goes to, and the day it was sent to each (blank: not sent yet). */
export const LiabilityRfqInputSchema = z
  .strictObject({
    insurers: z
      .array(
        z.strictObject({
          insurerId: ObjectIdSchema,
          sentOn: z.iso.date({ error: 'Enter the date as YYYY-MM-DD' }).nullable(),
        }),
      )
      .max(MAX_LIABILITY_QUOTES, `Choose at most ${MAX_LIABILITY_QUOTES} insurers`),
  })
  .refine(
    (input) => new Set(input.insurers.map((item) => item.insurerId)).size === input.insurers.length,
    { path: ['insurers'], message: 'Each insurer once' },
  );
export type LiabilityRfqInput = z.infer<typeof LiabilityRfqInputSchema>;

/** The placement: the insurer, option and premium line accepted, and the policy once issued. */
export const LiabilityPlacementInputSchema = z
  .strictObject({
    insurerId: ObjectIdSchema,
    optionId: RowIdSchema,
    variantId: RowIdSchema.nullable(),
    /** Recorded once the insurer issues the policy; the case is then placed. */
    policyNumber: optionalText(100),
    policyStart: z.iso.date({ error: 'Enter the date as YYYY-MM-DD' }).nullable(),
    policyEnd: z.iso.date({ error: 'Enter the date as YYYY-MM-DD' }).nullable(),
  })
  .refine(
    (input) => !input.policyStart || !input.policyEnd || input.policyEnd > input.policyStart,
    { path: ['policyEnd'], message: 'The policy must end after it starts' },
  );
export type LiabilityPlacementInput = z.infer<typeof LiabilityPlacementInputSchema>;

const PremiumFiguresSchema = z.object({
  netPremium: z.string(),
  gst: z.string(),
  totalPremium: z.string(),
});
export type LiabilityPremiumFigures = z.infer<typeof PremiumFiguresSchema>;

export const LiabilityCaseSchema = z.object({
  id: ObjectIdSchema,
  reference: z.string(),
  product: LiabilityProductSchema,
  type: z.enum(LIABILITY_TYPES),
  client: z.object({
    id: ObjectIdSchema,
    name: z.string(),
    gstin: z.string().nullable(),
    address: z.string(),
    city: z.string(),
  }),
  /** GST % in force when the case was created, for the premium lines. */
  gstRatePercent: z.string(),
  dueDate: z.iso.date(),
  policyStart: z.iso.date(),
  policyEnd: z.iso.date(),
  natureOfBusiness: z.string().nullable(),
  website: z.string().nullable(),
  riskLocations: z.array(z.string()),
  options: z.array(LiabilityOptionSchema),
  variants: z.array(LiabilityVariantSchema),
  deductibles: z.array(LiabilityTermSchema),
  coverages: z.array(LiabilityTermSchema),
  exclusions: z.array(LiabilityTermSchema),
  subjectivities: z.array(z.string()),
  lifts: z.array(LiabilityLiftSchema),
  existing: LiabilityExistingPolicySchema.nullable(),
  answers: z.record(z.string(), z.string()),
  quotes: z.array(
    z.object({
      insurerId: ObjectIdSchema,
      insurerName: z.string(),
      paymentInFavourOf: z.string().nullable(),
      premiums: z.array(LiabilityPremiumSchema),
      responses: z.record(z.string(), z.string()),
    }),
  ),
  recommendedInsurerId: ObjectIdSchema.nullable(),
  remarks: z.string().nullable(),
  stage: z.enum(LIABILITY_STAGES),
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
      variantId: z.string().nullable(),
      /** "Option-1 (₹5,00,00,000) — Without Product Recall…". */
      choiceLabel: z.string(),
      premium: PremiumFiguresSchema.nullable(),
      paymentInFavourOf: z.string().nullable(),
      policyNumber: z.string().nullable(),
      policyStart: z.iso.date().nullable(),
      policyEnd: z.iso.date().nullable(),
      updatedAt: IsoDateTimeSchema,
    })
    .nullable(),
  /** What the Data Sheet still needs before the RFQ; empty when complete. */
  missing: z.array(z.string()),
  owner: z.object({ id: ObjectIdSchema, name: z.string() }),
  createdAt: IsoDateTimeSchema,
  updatedAt: IsoDateTimeSchema,
});
export type LiabilityCase = z.infer<typeof LiabilityCaseSchema>;

export const LiabilityCaseSummarySchema = z.object({
  id: ObjectIdSchema,
  reference: z.string(),
  product: LiabilityProductSchema,
  type: z.enum(LIABILITY_TYPES),
  stage: z.enum(LIABILITY_STAGES),
  clientName: z.string(),
  dueDate: z.iso.date(),
  policyStart: z.iso.date(),
  policyEnd: z.iso.date(),
  /** Option 1's limit, when set. */
  limit: z.string().nullable(),
  insurers: z.number(),
  ready: z.boolean(),
  updatedAt: IsoDateTimeSchema,
});
export type LiabilityCaseSummary = z.infer<typeof LiabilityCaseSummarySchema>;
export const LiabilityCaseListSchema = z.object({ items: z.array(LiabilityCaseSummarySchema) });

/** A proposal form (one sheet of the workbook's Data Sheet), item by item. */
export const LiabilityQuestionnaireItemSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('heading'), text: z.string() }),
  z.object({ kind: z.literal('note'), text: z.string() }),
  /** Signed on paper: printed with a blank line, not answered on screen. */
  z.object({ kind: z.literal('sign'), text: z.string() }),
  z.object({
    kind: z.literal('question'),
    id: z.string(),
    text: z.string(),
    /** What the case already knows for this question, printed when it is not answered. */
    prefill: z.enum(['insured', 'website', 'business', 'period']).optional(),
  }),
  z.object({
    kind: z.literal('table'),
    id: z.string(),
    columns: z.array(z.string()),
    /** A label per row; null for a blank row whose first column is answered too. */
    rows: z.array(z.string().nullable()),
  }),
]);
export type LiabilityQuestionnaireItem = z.infer<typeof LiabilityQuestionnaireItemSchema>;
export const LiabilityQuestionnaireFormSchema = z.object({
  key: z.string(),
  title: z.string(),
  items: z.array(LiabilityQuestionnaireItemSchema),
});
export type LiabilityQuestionnaireForm = z.infer<typeof LiabilityQuestionnaireFormSchema>;

/** A product's starting point: the client's format, and its add-on master covers. */
export const LiabilityTemplateSchema = z.object({
  product: LiabilityProductSchema,
  questionnaire: z.array(LiabilityQuestionnaireFormSchema),
  options: z.array(LiabilityOptionSchema),
  variants: z.array(LiabilityVariantSchema),
  deductibles: z.array(LiabilityTermSchema),
  coverages: z.array(LiabilityTermSchema),
  exclusions: z.array(LiabilityTermSchema),
  subjectivities: z.array(z.string()),
  /** The active covers of the product's list in the add-on master, offered on the go. */
  masterAddons: z.array(z.string()),
});
export type LiabilityTemplate = z.infer<typeof LiabilityTemplateSchema>;

/** Net premium, GST at the case's rate (to the paisa) and the total. */
export function liabilityPremium(netPremium: string, gstRatePercent: string) {
  const figures = ebPremium(netPremium, gstRatePercent);
  return { netPremium: figures.basePremium, gst: figures.gst, totalPremium: figures.totalPremium };
}

/** The premium lines of an option: one per variant, or the option itself when there are none. */
export function liabilityPremiumLines(
  record: Pick<LiabilityDataSheetInput, 'options' | 'variants'>,
): { optionId: string; variantId: string | null }[] {
  return record.options.flatMap((option): { optionId: string; variantId: string | null }[] =>
    record.variants.length === 0
      ? [{ optionId: option.id, variantId: null }]
      : record.variants.map((variant) => ({ optionId: option.id, variantId: variant.id })),
  );
}

/** An insurer's net premium for a premium line, or null. */
export function liabilityNetPremium(
  quote: { premiums: readonly LiabilityPremium[] },
  optionId: string,
  variantId: string | null,
): string | null {
  return (
    quote.premiums.find(
      (premium) => premium.optionId === optionId && premium.variantId === variantId,
    )?.netPremium ?? null
  );
}

/** The insurer quoting the lowest net premium for a premium line (two or more quoted), or null. */
export function liabilityLowestInsurer(
  quotes: readonly { insurerId: string; premiums: readonly LiabilityPremium[] }[],
  optionId: string,
  variantId: string | null,
): string | null {
  const quoted = quotes.flatMap((quote) => {
    const premium = liabilityNetPremium(quote, optionId, variantId);
    return premium === null ? [] : [{ insurerId: quote.insurerId, premium }];
  });
  if (quoted.length < 2) return null;
  return quoted.reduce((min, item) => (compareDecimal(item.premium, min.premium) < 0 ? item : min))
    .insurerId;
}

/** "Option-1 — With Product Recall…", the words for a premium line. */
export function liabilityLineLabel(
  record: Pick<LiabilityDataSheetInput, 'options' | 'variants'>,
  optionId: string,
  variantId: string | null,
): string {
  const option = record.options.find((item) => item.id === optionId)?.label ?? 'Option';
  const variant = variantId ? record.variants.find((item) => item.id === variantId)?.label : null;
  return variant ? `${option} — ${variant}` : option;
}

/** What the Data Sheet needs before the RFQ is sent. */
export function liabilityMissing(
  product: LiabilityProduct,
  type: LiabilityType,
  sheet: Pick<
    LiabilityDataSheetInput,
    'natureOfBusiness' | 'options' | 'riskLocations' | 'existing'
  >,
): string[] {
  const missing: string[] = [];
  if (!sheet.natureOfBusiness) missing.push('Enter the nature of business');
  if (!sheet.options.some((option) => option.limit)) {
    missing.push(
      `Enter the ${liabilityLimitWord(product)
        .replace(/ \(.*\)$/, '')
        .toLowerCase()} for an option`,
    );
  }
  if (LIABILITY_FEATURES[product].riskLocations && sheet.riskLocations.length === 0) {
    missing.push('Add at least one risk location');
  }
  if (type !== 'NEW' && !sheet.existing?.insurer) {
    missing.push('Enter the expiring policy’s insurer');
  }
  return missing;
}

/** The stage a case has reached, from its work. */
export function liabilityStage(record: {
  missing: readonly string[];
  rfqSent: boolean;
  quoted: boolean;
  recommended: boolean;
  placement: { policyNumber: string | null } | null;
}): LiabilityStage {
  if (record.placement?.policyNumber) return 'PLACED';
  if (record.placement) return 'PLACEMENT_SLIP';
  if (record.recommended) return 'QCR';
  if (record.quoted) return 'QUOTES';
  if (record.rfqSent) return 'RFQ';
  return record.missing.length === 0 ? 'RFQ' : 'DATA_SHEET';
}
