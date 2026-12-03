import { z } from 'zod';
import { IsoDateTimeSchema, ObjectIdSchema, blankAsNull } from './common.ts';
import { FIRE_GROUPS, OTHER_SECTIONS } from './proposals.ts';

// QCR import: a QCR (quote comparison report) of last year, uploaded as a PDF, is read by OCR; a
// person checks and corrects what was read, and the platform creates this year's renewal of the
// right line from it, with last year's insurer, policy, period and figures as the Existing
// figures. Every import is kept in a register with the new proposal's number.

export const QCR_IMPORT_LINES = ['PROPERTY', 'GMC', 'GPA', 'GTLI', 'WC'] as const;
export const QcrImportLineSchema = z.enum(QCR_IMPORT_LINES);
export type QcrImportLine = z.infer<typeof QcrImportLineSchema>;
export const QCR_IMPORT_LINE_LABELS: Record<QcrImportLine, string> = {
  PROPERTY: 'Property (Fire and allied)',
  GMC: 'GMC (Group Health)',
  GPA: 'GPA (Group Personal Accident)',
  GTLI: 'GTLI (Group Term Life)',
  WC: 'Workmen compensation',
};
/** The permission each line's renewal needs to be created. */
export const QCR_IMPORT_LINE_PERMISSIONS = {
  PROPERTY: 'property.create',
  GMC: 'gmc.create',
  GPA: 'gpa.create',
  GTLI: 'gtli.create',
  WC: 'wc.create',
} as const satisfies Record<QcrImportLine, string>;

export const QCR_IMPORT_STATUSES = ['READ', 'CREATED', 'DISCARDED'] as const;
export type QcrImportStatus = (typeof QCR_IMPORT_STATUSES)[number];
export const QCR_IMPORT_STATUS_LABELS: Record<QcrImportStatus, string> = {
  READ: 'To review',
  CREATED: 'Renewal created',
  DISCARDED: 'Discarded',
};

/** Largest QCR file read, in bytes. */
export const MAX_QCR_IMPORT_BYTES = 10 * 1024 * 1024;

/** The Property sections a QCR's figures may be given for: Fire, then the other sections. */
export const QCR_PROPERTY_SECTIONS = ['FIRE', ...OTHER_SECTIONS] as const;

const ReadRupees = z
  .string()
  .regex(/^\d{1,13}$/)
  .nullable();
const ReadAmount = z
  .string()
  .regex(/^\d{1,13}(\.\d{1,2})?$/)
  .nullable();

/** What the OCR read from the QCR: candidate values only, checked by a person before use. */
export const QcrReadingSchema = z.object({
  reader: z.enum(['GEMINI']).nullable(),
  /** True when nothing could be read: everything is typed on the review screen. */
  manualEntryRequired: z.boolean(),
  message: z.string().nullable(),
  line: QcrImportLineSchema.nullable(),
  /** The QCR's own reference, as printed. */
  qcrReference: z.string().nullable(),
  client: z.object({
    name: z.string().nullable(),
    gstin: z.string().nullable(),
    address: z.string().nullable(),
  }),
  /** The insurer the QCR recommends or the client chose. */
  insurer: z.string().nullable(),
  policyNumber: z.string().nullable(),
  product: z.string().nullable(),
  periodStart: z.iso.date().nullable(),
  periodEnd: z.iso.date().nullable(),
  /** Property: sum insured and premium per section; FIRE is the Fire total. */
  sections: z.array(
    z.object({ code: z.enum(QCR_PROPERTY_SECTIONS), sumInsured: ReadRupees, premium: ReadAmount }),
  ),
  /** Property: the Fire sum insured by line, when printed. */
  fireLines: z.array(z.object({ group: z.enum(FIRE_GROUPS), sumInsured: ReadRupees })),
  /** GMC, GPA, GTLI: lives covered; WC: persons. */
  lives: z.number().int().nullable(),
  /** GMC, GPA, GTLI, WC: the total sum insured. */
  sumInsured: ReadRupees,
  netPremium: ReadAmount,
  gst: ReadAmount,
  totalPremium: ReadAmount,
  /** What was read with a doubt, or left out, in words. */
  warnings: z.array(z.string()),
});
export type QcrReading = z.infer<typeof QcrReadingSchema>;

/** A register row: the uploaded QCR, what was read, and the renewal created from it. */
export const QcrImportSchema = z.object({
  id: ObjectIdSchema,
  fileName: z.string(),
  status: z.enum(QCR_IMPORT_STATUSES),
  reading: QcrReadingSchema,
  /** The client suggested from the QCR (GSTIN, then name), or the one the renewal was created for. */
  client: z.object({ id: ObjectIdSchema, name: z.string() }).nullable(),
  /** The renewal created from it: the new proposal's (case's) number. */
  created: z
    .object({ line: QcrImportLineSchema, id: ObjectIdSchema, reference: z.string() })
    .nullable(),
  createdAt: IsoDateTimeSchema,
  createdBy: z.string(),
  updatedAt: IsoDateTimeSchema,
});
export type QcrImport = z.infer<typeof QcrImportSchema>;
export const QcrImportListSchema = z.object({ items: z.array(QcrImportSchema) });

export const QcrImportIdParamsSchema = z.strictObject({ id: ObjectIdSchema });
export const QcrImportUploadQuerySchema = z.strictObject({
  fileName: z.string().trim().min(1).max(200).default('qcr.pdf'),
});

const Text = (max: number) => z.string().trim().max(max, 'This is too long');
const Rupees = z
  .string()
  .trim()
  .regex(/^\d{1,13}$/, 'Enter whole rupees, digits only');
const Amount = z
  .string()
  .trim()
  .regex(/^\d{1,13}(\.\d{1,2})?$/, 'Enter rupees, with paise at most');
const DateSchema = z.iso.date({ error: 'Enter a date' });

/** Last year's policy as the person checked it: the renewal's Existing figures. */
export const QcrExistingInputSchema = z.strictObject({
  insurer: Text(200).min(1, 'Enter the insurer'),
  policyNumber: blankAsNull(Text(100)).default(null),
  product: blankAsNull(Text(200)).default(null),
  periodStart: blankAsNull(DateSchema).default(null),
  periodEnd: blankAsNull(DateSchema).default(null),
  /** Property: sum insured (and premium) per section; FIRE is the Fire total. */
  sections: z
    .array(
      z.strictObject({
        code: z.enum(QCR_PROPERTY_SECTIONS),
        sumInsured: Rupees,
        premium: blankAsNull(Amount).default(null),
      }),
    )
    .max(QCR_PROPERTY_SECTIONS.length)
    .default([]),
  fireLines: z
    .array(z.strictObject({ group: z.enum(FIRE_GROUPS), sumInsured: Rupees }))
    .max(FIRE_GROUPS.length)
    .default([]),
  /** GMC, GPA, GTLI: lives covered; WC: persons. */
  lives: z.number().int('Enter a whole number').min(0).max(1_000_000).nullable().default(null),
  sumInsured: blankAsNull(Rupees).default(null),
  netPremium: blankAsNull(Amount).default(null),
  gst: blankAsNull(Amount).default(null),
  totalPremium: blankAsNull(Amount).default(null),
});
export type QcrExistingInput = z.infer<typeof QcrExistingInputSchema>;

/** Creates this year's renewal from a checked import. */
export const CreateFromQcrRequestSchema = z
  .strictObject({
    line: QcrImportLineSchema,
    clientId: ObjectIdSchema,
    /** This year's policy period and when quotes are needed. */
    policyStart: DateSchema,
    policyEnd: DateSchema,
    dueDate: z.iso.date({ error: 'Enter the date quotes are needed by' }),
    /** Property: the client's risk locations the renewal covers. */
    locationIds: z.array(ObjectIdSchema).max(200).default([]),
    existing: QcrExistingInputSchema,
  })
  .superRefine((body, context) => {
    if (body.policyEnd <= body.policyStart) {
      context.addIssue({
        code: 'custom',
        path: ['policyEnd'],
        message: 'The policy period must end after it starts',
      });
    }
    const { existing } = body;
    if (existing.periodStart && existing.periodEnd && existing.periodEnd <= existing.periodStart) {
      context.addIssue({
        code: 'custom',
        path: ['existing', 'periodEnd'],
        message: 'Last year’s period must end after it starts',
      });
    }
    const codes = existing.sections.map((section) => section.code);
    if (new Set(codes).size !== codes.length) {
      context.addIssue({
        code: 'custom',
        path: ['existing', 'sections'],
        message: 'Each section once',
      });
    }
    const groups = existing.fireLines.map((line) => line.group);
    if (new Set(groups).size !== groups.length) {
      context.addIssue({
        code: 'custom',
        path: ['existing', 'fireLines'],
        message: 'Each Fire line once',
      });
    }
    if (body.line === 'PROPERTY' && codes.length === 0 && groups.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['existing', 'sections'],
        message: 'Enter last year’s sum insured for at least one section',
      });
    }
  });
export type CreateFromQcrRequest = z.infer<typeof CreateFromQcrRequestSchema>;
export type CreateFromQcrFormValues = z.input<typeof CreateFromQcrRequestSchema>;
