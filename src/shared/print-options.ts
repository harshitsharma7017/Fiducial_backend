import { z } from 'zod';

// What a case prints on its documents (client review, 28 Dec 2026). Warranties, exclusions and
// conditions stay in the system but are left out of every RFQ unless switched on; clauses are
// printed unless switched off. The lowest premium and last year's premium can be switched off.

export const PRINT_OPTION_KEYS = [
  'clauses',
  'warranties',
  'exclusions',
  'conditions',
  'lastYearPremium',
  'lowestPremium',
] as const;
export type PrintOptionKey = (typeof PRINT_OPTION_KEYS)[number];

export const PRINT_OPTION_LABELS: Record<PrintOptionKey, string> = {
  clauses: 'Clauses on the RFQ',
  warranties: 'Warranties on the RFQ',
  exclusions: 'Exclusions on the RFQ',
  conditions: 'Conditions on the RFQ',
  lastYearPremium: 'Last year’s premium on the Data Sheet and RFQ',
  lowestPremium: 'Lowest total premium on the QCR',
};

export type PrintOptions = Record<PrintOptionKey, boolean>;
export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  clauses: true,
  warranties: false,
  exclusions: false,
  conditions: false,
  lastYearPremium: true,
  lowestPremium: true,
};

export const PrintOptionsSchema = z.strictObject({
  clauses: z.boolean().default(DEFAULT_PRINT_OPTIONS.clauses),
  warranties: z.boolean().default(DEFAULT_PRINT_OPTIONS.warranties),
  exclusions: z.boolean().default(DEFAULT_PRINT_OPTIONS.exclusions),
  conditions: z.boolean().default(DEFAULT_PRINT_OPTIONS.conditions),
  lastYearPremium: z.boolean().default(DEFAULT_PRINT_OPTIONS.lastYearPremium),
  lowestPremium: z.boolean().default(DEFAULT_PRINT_OPTIONS.lowestPremium),
});

/** The options as saved, with the defaults for any not saved (cases older than an option). */
export function printOptionsOf(
  saved: Partial<Record<PrintOptionKey, boolean | null>> | null | undefined,
): PrintOptions {
  return Object.fromEntries(
    PRINT_OPTION_KEYS.map((key) => [key, saved?.[key] ?? DEFAULT_PRINT_OPTIONS[key]]),
  ) as PrintOptions;
}

export type WordingKind = 'clauses' | 'warranties' | 'exclusions' | 'conditions';

/**
 * What a line of wording is, from the heading it stands under, or from its own words when it has
 * none. Empty for wording that is none of the four (perils covered, extra covers).
 */
export function wordingKinds(group: string | null, label: string): WordingKind[] {
  const words = group ?? label;
  const restrictive: WordingKind[] = [
    ...(/warrant/i.test(words) ? (['warranties'] as const) : []),
    ...(/exclu/i.test(words) ? (['exclusions'] as const) : []),
  ];
  if (restrictive.length > 0) return restrictive;
  if (/clause/i.test(words)) return ['clauses'];
  if (/condition/i.test(words) || group === null) return ['conditions'];
  return [];
}

/** Whether the RFQ prints a line of wording; `otherwise` decides for wording of no kind. */
export function printsWording(
  print: PrintOptions,
  row: { group: string | null; label: string },
  otherwise = true,
): boolean {
  const kinds = wordingKinds(row.group, row.label);
  return kinds.length === 0 ? otherwise : kinds.some((kind) => print[kind]);
}

/** A Data Sheet kept as it was before a later version replaced it, for the case's history. */
export const DataSheetVersionSchema = z.object({
  version: z.number().int().min(1),
  /** When and by whom it was replaced by the next version. */
  replacedAt: z.iso.datetime(),
  replacedBy: z.string(),
});
export type DataSheetVersion = z.infer<typeof DataSheetVersionSchema>;
export const DataSheetVersionsResponseSchema = z.object({
  current: z.number().int().min(1),
  /** The earlier versions, newest first. */
  items: z.array(DataSheetVersionSchema),
});
export type DataSheetVersionsResponse = z.infer<typeof DataSheetVersionsResponseSchema>;
